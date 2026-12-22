import crypto from 'node:crypto';
import net from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readWebConfig } from '../apps/web/config';
import type { WebRunner } from '../apps/web/runner';
import { createWebService } from '../apps/web/server';

const authorize = '/auth/huggingmath/authorize';
const token = '/auth/huggingmath/token';
const callback = 'http://127.0.0.1:4567/accounts/shared/callback/';
const clientSecret = 'huggingmath-fixture-secret-0123456789';
const workbenchEmail = 'researcher@example.org';
const hugEmail = 'contributor@example.org';
const state = crypto.randomBytes(32).toString('base64url');
const verifier = crypto.randomBytes(32).toString('base64url');
const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
const authRoute = authorize + '?' + new URLSearchParams({ state, code_challenge: challenge });
const runner: WebRunner = {
  async readiness() {
    return { ready: true, nativeTeam: true, message: 'test' };
  },
  async run() {
    throw new Error('This sign-in fixture must not run a model.');
  },
};

describe('HuggingMath email login', () => {
  let service: ReturnType<typeof createWebService>;
  let site: string;
  let code: string;
  let sentTo: string;
  let deliveries: number;

  beforeEach(async () => {
    sentTo = '';
    deliveries = 0;
    const reservation = net.createServer();
    await new Promise<void>(resolve => reservation.listen(0, '127.0.0.1', resolve));
    const port = (reservation.address() as net.AddressInfo).port;
    await new Promise<void>(resolve => reservation.close(() => resolve()));
    site = 'http://127.0.0.1:' + port;
    service = createWebService(
      readWebConfig({
        THEOREMOS_WEB_PUBLIC_URL: site,
        THEOREMOS_WEB_AUTH: 'email',
        THEOREMOS_WEB_SMTP_URL: 'log:',
        THEOREMOS_WEB_ALLOWLIST: workbenchEmail,
        THEOREMOS_WEB_TERMS_VERSION: 'v1',
        THEOREMOS_WEB_HUGGINGMATH_CALLBACK_URL: callback,
        THEOREMOS_WEB_HUGGINGMATH_CLIENT_SECRET: clientSecret,
        THEOREMOS_WEB_HUGGINGMATH_ALLOWLIST: hugEmail,
      }),
      runner,
      {
        sample: null,
        captchaAnswer: () => '12345',
        mailer: async message => {
          deliveries++;
          sentTo = message.to;
          code = /\b\d{6}\b/u.exec(message.text)![0];
        },
      },
    );
    await new Promise<void>(resolve => service.server.listen(port, '127.0.0.1', resolve));
  });
  afterEach(async () => {
    await service?.close();
  });

  const go = (route: string, init?: RequestInit) => fetch(site + route, { redirect: 'manual', ...init });
  function formId(html: string) {
    return /name="flow" type="hidden" value="([^"]+)"/u.exec(html)![1];
  }
  function postForm(body: Record<string, string>, origin = site) {
    return go(authorize, {
      method: 'POST',
      headers: { Origin: origin },
      body: new URLSearchParams(body),
    });
  }
  function exchange(code: string, codeVerifier = verifier, bearer = clientSecret) {
    return go(token, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + bearer, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, code_verifier: codeVerifier }),
    });
  }
  function granted(response: Response) {
    expect(response.status).toBe(303);
    const location = new URL(response.headers.get('location')!);
    expect(location.origin + location.pathname).toBe(callback);
    expect(location.searchParams.get('state')).toBe(state);
    return location.searchParams.get('code')!;
  }
  async function verificationPage(redirect: Response) {
    expect(redirect.status).toBe(303);
    const route = redirect.headers.get('location')!;
    expect(route).toBe(`${authorize}?verify=${state}`);
    const cookie = redirect.headers.getSetCookie()[0].split(';')[0];
    const page = await go(route, { headers: { Cookie: cookie } });
    expect(page.status).toBe(200);
    return page.text();
  }
  async function sendSharedCode(email: string, workbenchTerms = false) {
    const page = await go(authRoute);
    expect(page.status).toBe(200);
    const send = await postForm({ flow: formId(await page.text()), email, captcha: '12345' });
    expect(sentTo).toBe(email);
    const verification = await verificationPage(send);
    if (workbenchTerms) expect(verification).toContain('name="workbench_terms"');
    if (email === hugEmail) expect(verification).not.toContain('name="workbench_terms"');
    return formId(verification);
  }
  async function login(email: string, workbenchTerms = false) {
    const flow = await sendSharedCode(email, workbenchTerms);
    return postForm({ flow, code, ...(workbenchTerms ? { workbench_terms: 'accepted' } : {}) });
  }
  async function workbenchPost() {
    const bootstrap = await go('/api/session');
    const cookie = bootstrap.headers.get('set-cookie')!.split(';')[0];
    const { csrfToken } = await bootstrap.json();
    return (path: string, body: unknown) =>
      go(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie, 'X-CSRF-Token': csrfToken },
        body: JSON.stringify(body),
      });
  }
  async function sendWorkbenchCode(post: Awaited<ReturnType<typeof workbenchPost>>) {
    const captcha = await (await post('/api/auth/captcha', {})).json();
    return post('/api/auth/code', { email: workbenchEmail, captchaId: captcha.id, captcha: '12345' });
  }
  async function workbenchOtp(terms: boolean) {
    const post = await workbenchPost();
    expect((await sendWorkbenchCode(post)).status).toBe(200);
    return post('/api/auth/verify', { email: workbenchEmail, code, terms, termsVersion: 'v1' });
  }

  it.each(['password', 'code'])('cancels at the %s step and returns to the community', async step => {
    let html = await (await go(authRoute)).text();
    if (step === 'code') {
      html = await verificationPage(await postForm({ flow: formId(html), email: hugEmail, captcha: '12345' }));
      expect(html).toContain('Check your email');
    }
    expect(html).toContain('name="cancel" value="1">Cancel sign-in');
    const cancel = { flow: formId(html), cancel: '1' };
    const response = await postForm(cancel);
    expect(response.status).toBe(303);
    const destination = new URL(response.headers.get('location')!);
    expect(destination.origin + destination.pathname).toBe(callback);
    expect(Object.fromEntries(destination.searchParams)).toEqual({ state, error: 'access_denied' });
    expect(response.headers.get('set-cookie')).toBeNull();
    expect((await postForm(cancel)).status).toBe(400);
  });

  it('keeps the email address when retrying the image verification', async () => {
    const initial = await (await go(authRoute)).text();
    const failed = await postForm({ flow: formId(initial), email: hugEmail, captcha: '00000' });
    expect(failed.status).toBe(200);
    expect(sentTo).toBe('');
    const retry = await failed.text();
    expect(retry).toContain('The code could not be sent.');
    const email = /name="email" value="([^"]*)"/u.exec(retry)?.[1];
    expect(email).toBe(hugEmail);
    expect(formId(retry)).not.toBe(formId(initial));
    const sent = await postForm({ flow: formId(retry), email: email!, captcha: '12345' });
    const verification = await verificationPage(sent);
    expect(verification).toContain('Check your email');
    expect(sentTo).toBe(hugEmail);
    expect(verification).not.toContain('autofocus');
    const wrongCode = code === '000000' ? '111111' : '000000';
    const rejected = await postForm({ flow: formId(verification), code: wrongCode });
    const retryCodePage = await verificationPage(rejected);
    expect(retryCodePage).toMatch(/<input[^>]*id="code"[^>]*autofocus[^>]*aria-describedby="login-error"/u);
    expect(retryCodePage).toContain('id="login-error"');
    const result = await postForm({ flow: formId(retryCodePage), code });
    expect((await (await exchange(granted(result))).json()).email).toBe(hugEmail);
  });

  it('lets readers correct the recipient before completing the same community sign-in', async () => {
    const firstPage = await (await go(authRoute)).text();
    const firstSend = await postForm({ flow: formId(firstPage), email: workbenchEmail, captcha: '12345' });
    const firstVerification = await verificationPage(firstSend);
    expect(firstVerification).toContain(`six-digit code sent to ${workbenchEmail}`);
    expect(firstVerification).toContain('name="change_email"');
    const edit = await postForm({ flow: formId(firstVerification), change_email: '1' });
    expect(edit.status).toBe(200);
    const editPage = await edit.text();
    expect(editPage).toContain(`name="email" value="${workbenchEmail}"`);
    const corrected = await postForm({ flow: formId(editPage), email: hugEmail, captcha: '12345' });
    const verification = await verificationPage(corrected);
    expect(sentTo).toBe(hugEmail);
    expect(verification).toContain(`six-digit code sent to ${hugEmail}`);
    const result = await postForm({ flow: formId(verification), code });
    expect((await (await exchange(granted(result))).json()).email).toBe(hugEmail);
  });

  it('reloads email verification without sending more mail and retires it on cancellation', async () => {
    const initial = await (await go(authRoute)).text();
    const sent = await postForm({ flow: formId(initial), email: hugEmail, captcha: '12345' });
    const first = await verificationPage(sent);
    expect(formId(await verificationPage(sent))).toBe(formId(first));
    expect(deliveries).toBe(1);
    const route = sent.headers.get('location')!;
    expect((await go(route)).status).toBe(400);
    expect((await postForm({ flow: formId(first), cancel: '1' })).status).toBe(303);
    const cookie = sent.headers.getSetCookie()[0].split(';')[0];
    expect((await go(route, { headers: { Cookie: cookie } })).status).toBe(400);
  });

  it('shares the resend limit and checks that the email code was issued for this sign-in flow', async () => {
    const flow = await sendSharedCode(workbenchEmail, true);
    const post = await workbenchPost();
    const otherFlow = await post('/api/auth/verify', { email: workbenchEmail, code, terms: true, termsVersion: 'v1' });
    expect(otherFlow.status).toBe(400);
    expect((await sendWorkbenchCode(post)).status).toBe(429);
    const result = await postForm({ flow, code, workbench_terms: 'accepted' });
    expect((await exchange(granted(result))).status).toBe(200);
  });

  it('proves a HuggingMath-only email and keeps the workbench session signed out', async () => {
    const loginResult = await login(hugEmail);
    const sharedCode = granted(loginResult);
    expect(loginResult.headers.get('set-cookie')).toBeNull();
    expect((await go('/')).headers.get('location')).toBe('/login.html');
    expect((await exchange(sharedCode, verifier, 'wrong-service-secret-0123456789')).status).toBe(401);
    expect((await exchange(sharedCode, 'x'.repeat(43))).status).toBe(400);
    const result = await exchange(sharedCode);
    expect(result.status).toBe(200);
    expect(result.headers.get('cache-control')).toContain('no-store');
    expect(await result.json()).toEqual({ sub: expect.stringMatching(/^[0-9a-f-]{36}$/u), email: hugEmail });
    expect((await exchange(sharedCode)).status).toBe(400);
  });

  it('authenticates imported community credentials without granting workbench admission', async () => {
    const username = 'previous-user',
      id = crypto.randomUUID(),
      password = 'fixture password';
    const key = crypto.createHash('sha256').update(username).digest('hex') + '.json';
    service.storage.createRecord(['accounts', key], {
      id,
      username,
      createdAt: new Date().toISOString(),
      huggingMathOnly: true,
    });
    const salt = 'fixtureSalt',
      iterations = 100000;
    service.storage.createRecord(['passwords', key], {
      algorithm: 'pbkdf2_sha256',
      iterations,
      salt,
      digest: crypto.pbkdf2Sync(password, salt, iterations, 32, 'sha256').toString('base64'),
    });
    const firstPage = await (await go(authRoute)).text();
    const failed = await postForm({ flow: formId(firstPage), login: username, password: 'wrong-fixture-password' });
    expect(failed.status).toBe(200);
    const retryPage = await failed.text();
    expect(retryPage).toContain(`name="login" type="text" value="${username}"`);
    expect(retryPage).not.toContain('wrong-fixture-password');
    const result = await postForm({ flow: formId(retryPage), login: username, password });
    expect(result.headers.get('set-cookie')).toBeNull();
    expect(await (await exchange(granted(result))).json()).toEqual({ sub: id, username });
    expect(service.auth!.allowed(username)).toBe(false);
  });

  it('reuses the existing verified account in both directions', async () => {
    const workbench = await workbenchOtp(true);
    expect(workbench.status).toBe(200);
    const cookie = workbench.headers.getSetCookie()[0].split(';')[0];
    const switchAccount = await go(authRoute + '&prompt=login', { headers: { Cookie: cookie } });
    expect(switchAccount.status).toBe(200);
    expect(await switchAccount.text()).toContain('name="password"');
    const identity = await (await exchange(granted(await go(authRoute, { headers: { Cookie: cookie } })))).json();
    const freshShared = await login(workbenchEmail);
    const sharedCookie = freshShared.headers.getSetCookie()[0].split(';')[0];
    expect(sharedCookie).toMatch(/^theoremos_session=/u);
    expect(await (await exchange(granted(freshShared))).json()).toEqual(identity);
    const session = await go('/api/session', { headers: { Cookie: sharedCookie } });
    expect((await session.json()).account.email).toBe(workbenchEmail);
  });

  it('requires workbench terms separately and rejects a cross-origin verification form', async () => {
    const page = await go(authRoute);
    const response = await postForm(
      { flow: formId(await page.text()), email: hugEmail, captcha: '12345' },
      'https://other.example',
    );
    expect(response.status).toBe(403);
    const result = await login(workbenchEmail);
    expect(result.headers.get('set-cookie')).toBeNull();
    expect((await exchange(granted(result))).status).toBe(200);
    const denied = await workbenchOtp(false);
    expect(denied.status).toBe(400);
  });

  it('lets an eligible user accept workbench terms during the same email verification', async () => {
    const response = await login(workbenchEmail, true);
    expect((await exchange(granted(response))).status).toBe(200);
    const cookie = response.headers.getSetCookie()[0].split(';')[0];
    const session = await (await go('/api/session', { headers: { Cookie: cookie } })).json();
    expect(session.account.email).toBe(workbenchEmail);
    expect(session.termsRequired).toBeUndefined();
  });
});
