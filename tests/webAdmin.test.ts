import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mathDigest } from '../src/math/mathRuntimeIo';
import type { WebJobs } from '../apps/web/jobs';
import { createAccountReport, recordChatUsage } from '../apps/web/adminAccounts';
import { createWebService } from '../apps/web/server';
import { readWebConfig } from '../apps/web/config';
import type { WebRunner } from '../apps/web/runner';
import type { WebAdminOverview, WebRun, WebSession } from '../apps/web/shared';

const runner: WebRunner = {
  async readiness() {
    return { ready: true, message: 'Test worker ready' };
  },
  async run() {
    /* No run is started here. */
  },
};
type Client = { cookie: string; csrf: string };

describe('admin accounts manage the allowlist and see beta totals, never other runs', () => {
  let root: string, baseUrl: string, file: string;
  let service: ReturnType<typeof createWebService>;
  let mail: { to: string; text: string }[];

  beforeEach(async () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'theoremos-web-admin-'));
    const reservation = net.createServer();
    await new Promise<void>(resolve => reservation.listen(0, '127.0.0.1', resolve));
    const port = (reservation.address() as net.AddressInfo).port;
    await new Promise<void>(resolve => reservation.close(() => resolve()));
    baseUrl = `http://127.0.0.1:${port}`;
    file = path.join(root, 'data', 'allowlist.txt');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# beta testers\nbob@example.org  # from the site form\n');
    const config = {
      ...readWebConfig({
        THEOREMOS_WEB_PORT: String(port),
        THEOREMOS_WEB_PUBLIC_URL: baseUrl,
        THEOREMOS_WEB_AUTH: 'email',
        THEOREMOS_WEB_SMTP_URL: 'log:',
        THEOREMOS_WEB_ALLOWLIST: 'carol@example.org',
        THEOREMOS_WEB_ADMINS: 'Admin@Example.org',
        THEOREMOS_WEB_DATA_ROOT: path.join(root, 'data'),
      }),
      staticRoot: root,
    };
    mail = [];
    service = createWebService(config, runner, {
      mailer: async message => {
        mail.push(message);
      },
      captchaAnswer: () => '12345',
    });
    await new Promise<void>(resolve => service.server.listen(port, '127.0.0.1', resolve));
  });
  afterEach(async () => {
    await service?.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  function request(route: string, client?: Client, body?: unknown, method = body === undefined ? 'GET' : 'POST') {
    return fetch(`${baseUrl}${route}`, {
      method,
      headers: {
        ...(client ? { Cookie: client.cookie, 'X-CSRF-Token': client.csrf } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }
  async function anonymous(): Promise<Client> {
    const response = await request('/api/session');
    return {
      cookie: response.headers.get('set-cookie')!.split(';')[0],
      csrf: ((await response.json()) as WebSession).csrfToken,
    };
  }
  async function login(email: string): Promise<Client> {
    const client = await anonymous();
    const { id } = await (await request('/api/auth/captcha', client, {})).json();
    expect((await request('/api/auth/code', client, { email, captchaId: id, captcha: '12345' })).status).toBe(200);
    const verified = await request('/api/auth/verify', client, {
      email,
      code: mail.at(-1)!.text.match(/\b\d{6}\b/u)![0],
    });
    expect(verified.status).toBe(200);
    return { cookie: verified.headers.get('set-cookie')!.split(';')[0], csrf: (await verified.json()).csrfToken };
  }
  const overview = async (client: Client) => {
    const response = await request('/api/admin/overview', client);
    expect(response.status).toBe(200);
    return (await response.json()) as WebAdminOverview;
  };
  const session = async (client: Client) => (await (await request('/api/session', client)).json()) as WebSession;

  it('lets an admin sign in without an allowlist entry and marks only admins in the session', async () => {
    const admin = await login('admin@example.org'),
      bob = await login('bob@example.org');
    expect((await session(admin)).account).toEqual({
      email: 'admin@example.org',
      admin: true,
      passwordSet: false,
      passwordResetAllowed: true,
    });
    expect((await session(bob)).account).toEqual({
      email: 'bob@example.org',
      passwordSet: false,
      passwordResetAllowed: true,
    });
  });

  it('refuses the admin routes to anonymous sessions and to accounts that are not admins', async () => {
    expect((await request('/api/admin/overview', await anonymous())).status).toBe(403);
    const bob = await login('bob@example.org');
    expect((await request('/api/admin/overview', bob)).status).toBe(403);
    expect((await request('/api/admin/allowlist', bob, { email: 'mallory@example.org' })).status).toBe(403);
    expect(fs.readFileSync(file, 'utf8')).not.toContain('mallory');
  });

  it('protects account usage, attributes replies and never exposes private task data', async () => {
    fs.writeFileSync(path.join(root, 'admin-accounts.template'), 'account report');
    const guest = await anonymous();
    const bob = await login('bob@example.org');
    const admin = await login('admin@example.org');
    for (const route of ['/admin/accounts', '/api/admin/accounts']) {
      expect((await fetch(baseUrl + route, { redirect: 'manual', headers: { Cookie: guest.cookie } })).status).toBe(
        route.startsWith('/api/') ? 403 : 302,
      );
      expect((await request(route, bob)).status).toBe(403);
      const response = await request(route, admin);
      expect(response.status).toBe(200);
      expect(response.headers.get('cache-control')).toContain('no-store');
    }
    expect((await request('/admin-accounts.template', bob)).status).toBe(404);
    const auth = service.auth!;
    const owner = 'account:' + auth.getAccount('bob@example.org')!.id;
    recordChatUsage(service.storage, auth, owner, { inputTokens: 10, outputTokens: 2 });
    recordChatUsage(service.storage, auth, owner);
    const run = {
      id: 'run-1',
      source: 'private-proof',
      result: { report: { usage: { totalTokens: 50 } } },
      observation: { inspection: { usage: { totalTokens: 45 } } },
    };
    const list = vi
      .spyOn(service.jobs, 'list')
      .mockImplementation(key => (key === owner ? [run as unknown as WebRun] : []));
    try {
      const result = await (await request('/api/admin/accounts', admin)).json();
      expect(result.accounts).toHaveLength(2);
      expect(result.accounts).toContainEqual(expect.objectContaining({ email: 'admin@example.org', tokens: 0 }));
      expect(result.accounts).toContainEqual(
        expect.objectContaining({
          email: 'bob@example.org',
          tokens: 62,
          usage: expect.objectContaining({ chat: { count: 2, reported: 1, tokens: 12 } }),
        }),
      );
      expect(JSON.stringify(result)).not.toMatch(/private-proof|apiKey|password|csrf|session|"id"/i);
    } finally {
      list.mockRestore();
    }
  });

  it('shows task stages and answering state by owner without billing in-flight answers or exposing raw turns', async () => {
    const admin = await login('admin@example.org');
    await login('bob@example.org');
    const auth = service.auth!;
    const owner = 'account:' + auth.getAccount('bob@example.org')!.id;
    const at = '2026-12-17T13:05:08.000Z';
    const task = {
      id: 'case',
      title: 'Fermat inequality',
      status: 'running',
      phase: 'proof_check_started',
      createdAt: at,
      updatedAt: at,
      events: [{ type: 'turn_started', at, message: 'private-activity', details: { turn: 2 } }],
      source: 'private-proof',
    };
    const jobs = { list: (key: string) => (key === owner ? [task] : []) } as unknown as WebJobs;
    let pending = true;
    const live = {
      current: (key: string) =>
        pending && key === owner ? { at, model: 'test', topic: 'Fermat discussion' } : undefined,
    };
    const getReport = createAccountReport(service.storage, jobs, service.formalizations, live);
    const read = () => getReport(auth, () => false).accounts;
    const accounts = read();
    expect(accounts.find(a => a.admin)?.activities).toEqual([]);
    const bob = accounts.find(a => !a.admin)!;
    expect(bob.usage.chat.count).toBe(0);
    expect(bob.activities).toContainEqual(
      expect.objectContaining({ title: 'Fermat inequality', step: '检查候选证明', round: 2 }),
    );
    expect(bob.activities).toContainEqual(
      expect.objectContaining({ title: 'Fermat discussion', status: 'running', tokens: null }),
    );
    expect(JSON.stringify(accounts)).not.toContain('private-');
    pending = false;
    recordChatUsage(service.storage, auth, owner, { totalTokens: 10 }, 'test', { at, topic: 'Fermat discussion' });
    Object.assign(task, {
      status: 'completed',
      result: { status: 'evaluated_failed', report: {}, proof: 'private-data' },
    });
    const done = read().find(a => !a.admin)!;
    expect(done.activities).toHaveLength(2);
    expect(done.activities.find(a => a.kind === 'research')?.step).toBe('证明验收未通过');
    expect(done.activities.find(a => a.kind === 'chat')).toMatchObject({
      title: 'Fermat discussion',
      status: 'completed',
      tokens: 10,
    });
    recordChatUsage(service.storage, auth, owner, undefined, 'test', { at, topic: 'api_key=private-value' });
    expect(JSON.stringify(read())).not.toContain('private-');
  });

  it('shares later turns only for new chats submitted with sharing on, and never re-enables a revoked chat', async () => {
    const admin = await login('admin@example.org');
    const bob = await login('bob@example.org');
    const owner = 'account:' + service.auth!.getAccount('bob@example.org')!.id;
    const createdAt = new Date().toISOString();
    const original = 'Test problem: sum the series';
    const read = vi.spyOn(service.formalizations, 'read').mockImplementation((user, id) => {
      expect(user).toBe(owner);
      return {
        id,
        original,
        environment: 'standard',
        model: 'fixture',
        effort: 'high',
        status: 'running',
        createdAt,
        updatedAt: createdAt,
      };
    });
    const create = async (formalizationId: string, shareWithAdmin?: boolean) => {
      const response = await request('/api/conversations', bob, { formalizationId, shareWithAdmin });
      expect(response.status).toBe(201);
      return (await response.json()).conversation;
    };
    const summaries = async () => {
      const report = await (await request('/api/admin/accounts', admin)).json();
      expect(JSON.stringify(report)).not.toContain(original);
      return report.accounts.find((account: { email: string }) => account.email === 'bob@example.org').sharedChats;
    };
    try {
      const legacy = crypto.randomUUID();
      await create(legacy);
      await create(legacy, true);
      await create(crypto.randomUUID(), false);
      expect(await summaries()).toEqual([]);
      const task = crypto.randomUUID();
      const conversation = await create(task, true);
      const [entry] = await summaries();
      expect(entry.ongoing).toBe(true);
      expect(service.conversations.list(owner).find(item => item.id === conversation.id)?.adminShareOngoing).toBe(true);
      const route = '/api/admin/conversations/' + entry.reference;
      expect((await request(route, bob)).status).toBe(403);
      const messages = async () => (await (await request(route, admin)).json()).messages;
      expect(await messages()).toEqual([expect.objectContaining({ text: original })]);
      const record = ['owners', mathDigest(owner), 'conversations', conversation.id + '.json'];
      const append = (text: string) => {
        conversation.messages.push({ ...conversation.messages[0], id: crypto.randomUUID(), text });
        service.storage.saveRecord(record, conversation);
      };
      append('Follow-up question');
      expect((await messages())[1]).toMatchObject({ text: 'Follow-up question' });
      const path = '/api/conversations/' + conversation.id + '/admin-share';
      expect((await request(path, bob, undefined, 'DELETE')).status).toBe(200);
      append('Private after revocation');
      expect((await create(task, true)).id).toBe(conversation.id);
      expect((await request(route, admin)).status).toBe(404);
      expect(await summaries()).toEqual([]);
    } finally {
      read.mockRestore();
    }
  });

  it('limits admin reads to the text shared by the owner, including older conversations', async () => {
    const admin = await login('admin@example.org');
    const bob = await login('bob@example.org');
    const carol = await login('carol@example.org');
    const owner = 'account:' + service.auth!.getAccount('bob@example.org')!.id;
    const id = crypto.randomUUID();
    const updatedAt = '2026-12-10T10:00:00.000Z';
    const record = ['owners', mathDigest(owner), 'conversations', id + '.json'];
    const turn = (role: string, text: string) => ({
      id: crypto.randomUUID(),
      role,
      kind: 'text',
      text,
      status: 'complete',
      createdAt: updatedAt,
    });
    const saved = {
      id,
      title: 'Private title',
      createdAt: updatedAt,
      updatedAt,
      messages: [
        turn('user', 'Original problem'),
        { ...turn('assistant', 'private run'), kind: 'task' },
        { ...turn('user', 'Why?'), requestId: 'private request' },
        turn('assistant', 'Because x = y. sk-privatecredential'),
        { ...turn('user', 'private guidance'), kind: 'guidance' },
        turn('user', 'What next?'),
        { ...turn('assistant', 'private partial'), status: 'error', error: 'private error' },
      ],
    };
    service.storage.saveRecord(record, saved);
    const share = '/api/conversations/' + id + '/admin-share';
    const reports = async () => (await (await request('/api/admin/accounts', admin)).json()).accounts;
    const shares = async () => {
      const accounts = await reports();
      expect(JSON.stringify(accounts)).not.toMatch(/private|Why\?|Because|Original problem/i);
      return accounts.find((account: { email: string }) => account.email === 'bob@example.org').sharedChats;
    };
    expect(await shares()).toEqual([]);
    expect((await request('/api/admin/conversations/' + id, admin)).status).toBe(404);
    expect((await request(share, { ...bob, csrf: 'bad' }, { updatedAt }, 'PUT')).status).toBe(403);
    expect((await request(share, carol, { updatedAt }, 'PUT')).status).toBe(404);
    expect((await request(share, admin, { updatedAt }, 'PUT')).status).toBe(404);
    expect((await request(share, bob, { updatedAt: '2026-01-01T00:00:00.000Z' }, 'PUT')).status).toBe(409);
    expect((await request(share, bob, { updatedAt }, 'PUT')).status).toBe(200);
    const [entry] = await shares();
    expect(entry.count).toBe(5);
    expect(service.conversations.list(owner)[0].adminSharedAt).toBe(entry.sharedAt);
    const route = '/api/admin/conversations/' + entry.reference;
    for (const visitor of [await anonymous(), carol, bob]) expect((await request(route, visitor)).status).toBe(403);
    expect((await request(route, admin, undefined, 'DELETE')).status).toBe(405);
    const response = await request(route, admin);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('no-store');
    const shared = await response.json();
    expect(shared.messages.map((message: { text: string }) => message.text)).toEqual([
      'Original problem',
      'Why?',
      'Because x = y. [已隐藏]',
      'What next?',
      '',
    ]);
    expect(JSON.stringify(shared)).not.toMatch(/private|requestId|guidance|"id"/i);
    expect(service.storage.getRecord(record)).toEqual(saved);
    saved.messages.push(turn('user', 'Later question'));
    service.storage.saveRecord(record, saved);
    expect(await (await request(route, admin)).json()).toEqual(shared);
    expect((await request(share, carol, undefined, 'DELETE')).status).toBe(200);
    expect((await request(route, admin)).status).toBe(200);
    expect((await request(share, bob, undefined, 'DELETE')).status).toBe(200);
    expect((await request(route, admin)).status).toBe(404);
    expect(await shares()).toEqual([]);
    expect((await request(share, bob, { updatedAt }, 'PUT')).status).toBe(200);
    const [again] = await shares();
    expect(again.reference).not.toBe(entry.reference);
    expect(again.count).toBe(6);
    expect((await request('/api/conversations/' + id, bob, undefined, 'DELETE')).status).toBe(200);
    expect((await request('/api/admin/conversations/' + again.reference, admin)).status).toBe(404);
    expect(await shares()).toEqual([]);
  });

  it('lists each address with its source and the accounts with milestones, but no runs', async () => {
    const admin = await login('admin@example.org');
    await login('bob@example.org');
    const view = await overview(admin);
    expect(view.allowlist).toEqual([
      { email: 'admin@example.org', source: 'admin', account: true },
      { email: 'bob@example.org', source: 'file', account: true },
      { email: 'carol@example.org', source: 'config', account: false },
    ]);
    expect(view.accounts.map(account => [account.email, account.admin, account.allowed])).toEqual(
      expect.arrayContaining([
        ['admin@example.org', true, true],
        ['bob@example.org', false, true],
      ]),
    );
    expect(view.funnel.map(step => [step.step, step.count])).toEqual([
      ['allowlisted', 3],
      ['logged_in', 2],
      ['submitted', 0],
      ['accepted', 0],
    ]);
    expect(view.editable).toBe(true);
    expect(JSON.stringify(view)).not.toMatch(/"(id|runs?|apiKey)"/u);
  });

  it('adds to the allowlist file keeping its comments, and the new address can sign in', async () => {
    const admin = await login('admin@example.org');
    expect((await request('/api/admin/allowlist', admin, { email: 'not an address' })).status).toBe(400);
    expect((await request('/api/admin/allowlist', admin, { email: 'carol@example.org' })).status).toBe(200);
    const added = await request('/api/admin/allowlist', admin, { email: ' Dave@Example.org ' });
    expect(added.status).toBe(200);
    expect(((await added.json()) as WebAdminOverview).allowlist).toContainEqual({
      email: 'dave@example.org',
      source: 'file',
      account: false,
    });
    expect(fs.readFileSync(file, 'utf8')).toBe(
      '# beta testers\nbob@example.org  # from the site form\ndave@example.org\n',
    );
    await login('dave@example.org');
    expect(fs.readdirSync(path.dirname(file)).filter(name => name.endsWith('.tmp'))).toEqual([]);
  });

  it('removes a file entry and signs that account out at once, but not admin or configured addresses', async () => {
    const admin = await login('admin@example.org'),
      bob = await login('bob@example.org');
    expect((await request('/api/admin/allowlist', admin, { email: 'admin@example.org' }, 'DELETE')).status).toBe(409);
    expect((await request('/api/admin/allowlist', admin, { email: 'carol@example.org' }, 'DELETE')).status).toBe(409);
    expect((await request('/api/admin/allowlist', admin, { email: 'nobody@example.org' }, 'DELETE')).status).toBe(404);
    const removed = await request('/api/admin/allowlist', admin, { email: 'bob@example.org' }, 'DELETE');
    expect(removed.status).toBe(200);
    const view = (await removed.json()) as WebAdminOverview;
    expect(view.allowlist.map(entry => entry.email)).not.toContain('bob@example.org');
    expect(view.accounts.find(account => account.email === 'bob@example.org')).toMatchObject({ allowed: false });
    expect(fs.readFileSync(file, 'utf8')).toBe('# beta testers\n');
    expect((await request('/api/runs', bob)).status).toBe(401);
    expect((await request('/api/runs', admin)).status).toBe(200);
  });

  it('needs the CSRF token to change the allowlist', async () => {
    const admin = await login('admin@example.org');
    expect(
      (await request('/api/admin/allowlist', { ...admin, csrf: 'wrong' }, { email: 'eve@example.org' })).status,
    ).toBe(403);
    expect(fs.readFileSync(file, 'utf8')).not.toContain('eve');
  });

  it('rejects admins without email login', () => {
    expect(() =>
      readWebConfig({ THEOREMOS_WEB_PUBLIC_URL: 'http://127.0.0.1:8787', THEOREMOS_WEB_ADMINS: 'admin@example.org' }),
    ).toThrow(/THEOREMOS_WEB_ADMINS needs email login/u);
  });
});
