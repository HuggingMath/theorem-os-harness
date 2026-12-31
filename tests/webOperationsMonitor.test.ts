import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  main,
  monitorOperations,
  type MonitorDependencies,
  type MonitorOptions,
} from '../scripts/web-operations-monitor';
import { readyConnections } from '../scripts/web-operations-tunnels';
import type { Operations } from '../scripts/web-operations';

const now = Date.parse('2026-11-08T02:00:00Z'),
  GiB = 1024 ** 3;
const currentId = 'a'.repeat(64);
const localStatus = (): Operations => ({
  maintenance: false,
  ready: true,
  queues: Object.fromEntries(
    ['research', 'formalization', 'explanation', 'conversation', 'precheck', 'untrackedWorkers'].map(name => [
      name,
      { running: 0, queued: 0 },
    ]),
  ),
  disk: { availableBytes: 100 * GiB, totalBytes: 200 * GiB },
  failures: { smtp: 0 },
});

describe('host operations monitor with disposable backups and offline dependencies', () => {
  let root: string, options: MonitorOptions, dependencies: MonitorDependencies;
  let status: Operations, inspected: { id: string; running: boolean; paused: boolean };
  let exitCode: string | number | undefined;
  const snapshot = (name = 'scheduled-latest', ageHours = 1, overrides: Record<string, unknown> = {}) => {
    const directory = path.join(options.backupRoot, name);
    fs.mkdirSync(directory);
    const manifest = JSON.stringify({
      schema: 'theorem-os.backup.v1',
      createdAt: new Date(now - ageHours * 3_600_000).toISOString(),
      files: [{ path: 'accounts/private.json', bytes: 2, sha256: '0'.repeat(64) }],
    });
    fs.writeFileSync(path.join(directory, 'snapshot.json'), manifest);
    fs.writeFileSync(
      path.join(directory, 'verification.json'),
      JSON.stringify({
        schema: 'theorem-os.backup-verification.v1',
        verifiedAt: new Date(now - 1000).toISOString(),
        manifestSha256: crypto.createHash('sha256').update(manifest).digest('hex'),
        files: 1,
        passed: true,
        ...overrides,
      }),
    );
    return directory;
  };
  const lease = (overrides: Record<string, unknown> = {}) => {
    fs.mkdirSync(options.stateRoot, { recursive: true });
    fs.writeFileSync(
      path.join(options.stateRoot, 'backup-lease.json'),
      JSON.stringify({
        containerId: currentId,
        owner: 'fixture-backup',
        startedAt: new Date(now - 30_000).toISOString(),
        ...overrides,
      }),
    );
  };
  const unavailable = () => {
    dependencies.command = vi.fn(async args =>
      args[0] === 'inspect'
        ? { exitCode: 0, stdout: JSON.stringify(inspected) }
        : { exitCode: 1, stdout: 'private provider error and credentials' },
    );
    dependencies.fetch = vi.fn(async () => {
      throw new Error('private origin and credentials');
    });
  };
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'theoremos-monitor-'));
    options = {
      container: 'fixture-web',
      baseUrl: 'https://workbench.example.test',
      stateRoot: path.join(root, 'state'),
      backupRoot: path.join(root, 'backups'),
    };
    fs.mkdirSync(options.backupRoot);
    status = localStatus();
    inspected = { id: currentId, running: true, paused: false };
    dependencies = {
      command: vi.fn(async args => ({
        exitCode: 0,
        stdout: JSON.stringify(args[0] === 'inspect' ? inspected : status),
      })),
      fetch: vi.fn(
        async input =>
          new Response(
            JSON.stringify(
              new URL(String(input)).pathname === '/healthz' ? { ok: true } : { ready: true, maintenance: false },
            ),
          ),
      ),
      disk: vi.fn(() => ({ availableBytes: 100 * GiB, totalBytes: 200 * GiB })),
      now: () => now,
    };
    exitCode = process.exitCode;
  });
  afterEach(() => {
    process.exitCode = exitCode;
    vi.restoreAllMocks();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('collects the existing local monitor and both public endpoints, writing only private aggregate state', async () => {
    snapshot();
    Object.assign(status, { private: 'secret should never be forwarded' });
    status.queues.privateProof = { running: 1, queued: 0 };
    const report = await monitorOperations(options, dependencies);
    expect(report).toMatchObject({
      healthy: true,
      incidents: [],
      expectedBackupPause: false,
      backup: { ageHours: 1, files: 1 },
      publicHealth: { ok: true },
      publicReadiness: { ok: true },
    });
    expect(dependencies.command).toHaveBeenCalledWith([
      'exec',
      'fixture-web',
      'bun',
      'scripts/web-operations.ts',
      'monitor',
      '--data-root',
      '/var/lib/theorem-os',
      '--container',
      'fixture-web',
      '--base-url',
      'http://127.0.0.1:8787',
      '--min-free-gib',
      '30',
      '--max-queue-seconds',
      '1800',
    ]);
    expect(vi.mocked(dependencies.fetch!).mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
      '/healthz',
      '/readyz',
    ]);
    expect(
      vi
        .mocked(dependencies.fetch!)
        .mock.calls.every(([, init]) => init?.redirect === 'error' && init.signal instanceof AbortSignal),
    ).toBe(true);
    const file = path.join(options.stateRoot, 'monitor.json'),
      written = fs.readFileSync(file, 'utf8');
    expect(JSON.parse(written)).toEqual(report);
    expect(written).not.toMatch(/secret|privateProof|private\.json|workbench\.example/);
    expect(fs.statSync(options.stateRoot).mode & 0o777).toBe(0o700);
    expect(fs.statSync(file).mode & 0o777).toBe(0o600);
    expect(fs.readdirSync(options.stateRoot)).toEqual(['monitor.json']);
  });

  it('retains existing readiness, data disk, queue and SMTP signals when the inner monitor exits nonzero', async () => {
    snapshot();
    status.ready = false;
    status.disk!.availableBytes = 1;
    status.queues.research = { running: 1, queued: 2, oldestQueuedAt: new Date(now - 3_600_000).toISOString() };
    status.failures = { smtp: 1 };
    dependencies.command = vi.fn(async args => ({
      exitCode: args[0] === 'inspect' ? 0 : 1,
      stdout: JSON.stringify(args[0] === 'inspect' ? inspected : status),
    }));
    const report = await monitorOperations(options, dependencies);
    expect(report.healthy).toBe(false);
    expect(report.incidents).toEqual([
      'service_not_ready',
      'disk_space_low',
      'research_queue_wait_long',
      'smtp_delivery_failed',
    ]);
  });

  it.each(['rejected', 'timeout', 'invalid-output', 'unexpected-nonzero'] as const)(
    'records %s command failure without exposing its diagnostics',
    async kind => {
      snapshot();
      dependencies.command = vi.fn(async args => {
        if (args[0] === 'inspect') return { exitCode: 0, stdout: JSON.stringify(inspected) };
        if (kind === 'rejected') throw new Error('private credentials from command stderr');
        return {
          exitCode: 1,
          stdout: kind === 'unexpected-nonzero' ? JSON.stringify(status) : 'private credentials from command stderr',
          timedOut: kind === 'timeout',
        };
      });
      const report = await monitorOperations(options, dependencies);
      expect(report.incidents).toEqual([
        kind === 'timeout' ? 'container_monitor_timed_out' : 'container_monitor_failed',
      ]);
      expect(JSON.stringify(report)).not.toContain('private credentials');
      expect(JSON.parse(fs.readFileSync(path.join(options.stateRoot, 'monitor.json'), 'utf8')).healthy).toBe(false);
    },
  );

  it('rechecks only the endpoint that timed out and records its recovery without logging the exception', async () => {
    snapshot();
    const request = dependencies.fetch!;
    const timeouts = vi.spyOn(AbortSignal, 'timeout');
    let failed = false;
    dependencies.fetch = vi.fn(async (url, init) => {
      if (!failed && new URL(String(url)).pathname === '/readyz') {
        failed = true;
        throw new DOMException('private upstream details', 'TimeoutError');
      }
      return request(url, init);
    });
    const report = await monitorOperations(options, dependencies);
    expect(report).toMatchObject({
      healthy: true,
      publicHealth: { ok: true, attempts: 1 },
      publicReadiness: { ok: true, attempts: 2, firstFailure: 'timeout', elapsedMs: expect.any(Number) },
    });
    expect(vi.mocked(dependencies.fetch!).mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
      '/healthz',
      '/readyz',
      '/readyz',
    ]);
    expect(timeouts.mock.calls.map(([ms]) => ms)).toEqual([15_000, 15_000, 5_000]);
    expect(JSON.stringify(report)).not.toContain('private upstream');
  });

  it('raises an incident after two transport failures and preserves the other endpoint result', async () => {
    snapshot();
    const request = dependencies.fetch!;
    dependencies.fetch = vi.fn(async (url, init) => {
      if (new URL(String(url)).pathname === '/healthz') throw new Error('private origin');
      return request(url, init);
    });
    const report = await monitorOperations(options, dependencies);
    expect(report).toMatchObject({
      healthy: false,
      incidents: ['public_health_failed'],
      publicHealth: { ok: false, attempts: 2, firstFailure: 'transport', failure: 'transport' },
      publicReadiness: { ok: true, attempts: 1 },
    });
    expect(dependencies.fetch).toHaveBeenCalledTimes(3);
    expect(JSON.stringify(report)).not.toContain('private origin');
  });

  it('reports invalid responses and explicit HTTP failures on their first occurrence', async () => {
    snapshot();
    dependencies.fetch = vi.fn(async url =>
      new URL(String(url)).pathname === '/healthz'
        ? new Response('private non-JSON response')
        : Response.json({ ready: false, maintenance: true }, { status: 503 }),
    );
    const report = await monitorOperations(options, dependencies);
    expect(report).toMatchObject({
      incidents: ['public_health_failed', 'public_not_ready'],
      publicHealth: { ok: false, status: 200, attempts: 1, failure: 'invalid_response' },
      publicReadiness: { ok: false, status: 503, maintenance: true, attempts: 1 },
    });
    expect(dependencies.fetch).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(report)).not.toContain('private non-JSON');
  });

  it('only reads manifests which could still contain the newest verified snapshot', async () => {
    snapshot('scheduled-old', 48, { verifiedAt: new Date(now - 36 * 3_600_000).toISOString() });
    const selected = snapshot('scheduled-selected', 2, { verifiedAt: new Date(now - 3_600_000).toISOString() });
    snapshot('scheduled-revalidated', 80);
    snapshot('scheduled-damaged', 0.1, { manifestSha256: 'f'.repeat(64) });
    const reads = vi.spyOn(fs, 'readFileSync');
    const report = await monitorOperations(options, dependencies);
    expect(report.backup?.ageHours).toBe(2);
    const manifests = reads.mock.calls.map(([file]) => String(file)).filter(file => file.endsWith('/snapshot.json'));
    expect(manifests).toContain(path.join(selected, 'snapshot.json'));
    expect(manifests).toHaveLength(3);
    expect(manifests.some(file => file.includes('scheduled-old/'))).toBe(false);
  });

  it('detects public failure and maintenance that has no current backup lease', async () => {
    snapshot();
    status.maintenance = true;
    status.ready = false;
    dependencies.fetch = vi.fn(
      async input =>
        new Response(
          JSON.stringify(
            new URL(String(input)).pathname === '/readyz'
              ? { ready: false, maintenance: true, error: 'private upstream detail' }
              : { ok: true },
          ),
          { status: 503 },
        ),
    );
    const report = await monitorOperations(options, dependencies);
    expect(report.incidents).toEqual(['public_health_failed', 'public_not_ready']);
    expect(JSON.stringify(report)).not.toContain('private upstream detail');
  });

  it('uses snapshot creation time for freshness, so revalidating an old backup does not renew it', async () => {
    snapshot('scheduled-old', 27);
    snapshot('before-release-manual', 0.1);
    snapshot('scheduled-tampered', 0.2, { manifestSha256: '0'.repeat(64) });
    dependencies.disk = () => ({ availableBytes: 2 * GiB, totalBytes: 100 * GiB });
    const report = await monitorOperations(options, dependencies);
    expect(report.backup).toMatchObject({ ageHours: 27 });
    expect(report.incidents).toEqual(['backup_disk_space_low', 'verified_backup_stale']);
  });

  it.each([
    { passed: false },
    { files: 2 },
    { manifestSha256: '0'.repeat(64) },
    { verifiedAt: 'invalid' },
    { verifiedAt: new Date(now + 1).toISOString() },
    { verifiedAt: new Date(now - 2 * 3_600_000).toISOString() },
  ])('ignores an invalid independent verification marker: %j', async marker => {
    snapshot('scheduled-invalid', 1, marker);
    expect((await monitorOperations(options, dependencies)).incidents).toEqual(['verified_backup_missing']);
  });

  it('ignores manual snapshots, missing markers and symlinked snapshot directories', async () => {
    const manual = snapshot('before-release-manual');
    const incomplete = snapshot('scheduled-incomplete');
    fs.unlinkSync(path.join(incomplete, 'verification.json'));
    fs.symlinkSync(manual, path.join(options.backupRoot, 'scheduled-link'));
    expect((await monitorOperations(options, dependencies)).incidents).toEqual(['verified_backup_missing']);
  });

  it('allows a matching recent backup pause without hiding backup disk or age failures', async () => {
    snapshot();
    lease();
    inspected.paused = true;
    unavailable();
    const first = await monitorOperations(options, dependencies);
    expect(first).toMatchObject({ healthy: true, expectedBackupPause: true, incidents: [] });
    dependencies.disk = () => ({ availableBytes: 1, totalBytes: 100 * GiB });
    const second = await monitorOperations({ ...options, maxBackupHours: 0.5 }, dependencies);
    expect(second).toMatchObject({
      healthy: false,
      expectedBackupPause: true,
      incidents: ['backup_disk_space_low', 'verified_backup_stale'],
    });
  });

  it('does not treat an inner monitoring warning as an exec failure during a lease', async () => {
    snapshot();
    lease();
    status.disk!.availableBytes = 1;
    dependencies.command = vi.fn(async args => ({
      exitCode: args[0] === 'inspect' ? 0 : 1,
      stdout: JSON.stringify(args[0] === 'inspect' ? inspected : status),
    }));
    const report = await monitorOperations(options, dependencies);
    expect(report).toMatchObject({ expectedBackupPause: false, incidents: ['disk_space_low'] });
  });

  it.each([
    { containerId: 'b'.repeat(64) },
    { startedAt: new Date(now - 120_000).toISOString() },
    { startedAt: new Date(now + 1).toISOString() },
    { startedAt: 'invalid' },
  ])('reports cleanup required rather than concealing failures for a stale or mismatched lease: %j', async invalid => {
    snapshot();
    lease(invalid);
    inspected.paused = true;
    unavailable();
    const report = await monitorOperations(options, dependencies);
    expect(report).toMatchObject({
      healthy: false,
      expectedBackupPause: false,
      incidents: ['backup_cleanup_required', 'container_monitor_failed', 'public_health_failed', 'public_not_ready'],
    });
  });

  it('requires an actual current container identity before honoring a lease', async () => {
    snapshot();
    lease();
    unavailable();
    const original = dependencies.command!;
    dependencies.command = async args =>
      args[0] === 'inspect' ? { exitCode: 1, stdout: 'private inspect error' } : original(args);
    expect((await monitorOperations(options, dependencies)).incidents).toEqual([
      'container_inspection_failed',
      'backup_cleanup_required',
      'container_monitor_failed',
      'public_health_failed',
      'public_not_ready',
    ]);
  });

  it('flags long periods without proof activity and clears after a new update', async () => {
    snapshot();
    options.maxProofIdleSeconds = 7200;
    status.queues.research = { running: 1, queued: 0, oldestActivityAt: new Date(now - 8_000_000).toISOString() };
    expect((await monitorOperations(options, dependencies)).incidents).toEqual(['proof_activity_stale']);
    status.queues.research.oldestActivityAt = new Date(now).toISOString();
    expect((await monitorOperations(options, dependencies)).healthy).toBe(true);
  });

  it('checks Docker root free space independently from the data disk and backup disk', async () => {
    snapshot();
    options.minRootFreeGiB = 60;
    dependencies.disk = directory => ({ availableBytes: (directory === '/' ? 45 : 100) * GiB, totalBytes: 200 * GiB });
    expect(await monitorOperations(options, dependencies)).toMatchObject({
      healthy: false,
      incidents: ['root_disk_space_low'],
      rootDisk: { availableBytes: 45 * GiB },
    });
    options.minRootFreeGiB = 40;
    expect((await monitorOperations(options, dependencies)).healthy).toBe(true);
  });

  it('reports unavailable backup storage and still saves the monitor result', async () => {
    fs.rmdirSync(options.backupRoot);
    delete dependencies.disk;
    const report = await monitorOperations(options, dependencies);
    expect(report.incidents).toEqual(['backup_disk_unavailable', 'backup_directory_unavailable']);
    expect(fs.existsSync(path.join(options.stateRoot, 'monitor.json'))).toBe(true);
  });

  it('reports a failed scheduled attempt immediately while a verified backup is fresh, without treating deferral as failure', async () => {
    snapshot();
    fs.mkdirSync(options.stateRoot);
    const file = path.join(options.stateRoot, 'backup.json');
    const writeStatus = (value: Record<string, unknown>) =>
      fs.writeFileSync(
        file,
        JSON.stringify({
          schema: 'theorem-os.scheduled-backup.v1',
          startedAt: new Date(now - 10_000).toISOString(),
          checkedAt: new Date(now).toISOString(),
          ...value,
        }),
      );
    writeStatus({
      status: 'failed',
      passed: false,
      error: 'private details must not be forwarded',
      cleanupRequired: false,
    });
    const failed = await monitorOperations(options, dependencies);
    expect(failed).toMatchObject({ healthy: false, incidents: ['scheduled_backup_failed'], backup: { ageHours: 1 } });
    expect(JSON.stringify(failed)).not.toContain('private details');
    for (const value of [
      { status: 'fresh', passed: true },
      { status: 'deferred', reason: 'active_work', passed: true },
      { status: 'deferred', reason: 'operator_maintenance', passed: true },
    ]) {
      writeStatus(value);
      expect((await monitorOperations(options, dependencies)).incidents).toEqual([]);
    }
  });

  it('replaces the current incident state after recovery and emits safe CLI JSON with a failing exit code', async () => {
    const print = vi.spyOn(console, 'log').mockImplementation(() => {});
    await main(
      [
        '--container',
        options.container,
        '--base-url',
        options.baseUrl,
        '--state-root',
        options.stateRoot,
        '--backup-root',
        options.backupRoot,
        '--min-free-gib',
        '35',
        '--max-queue-seconds',
        '60',
        '--max-backup-hours',
        '2',
      ],
      dependencies,
    );
    expect(process.exitCode).toBe(1);
    expect(JSON.parse(print.mock.calls[0][0])).toMatchObject({
      healthy: false,
      incidents: ['verified_backup_missing'],
    });
    snapshot();
    const report = await monitorOperations(options, dependencies);
    expect(report.healthy).toBe(true);
    expect(JSON.parse(fs.readFileSync(path.join(options.stateRoot, 'monitor.json'), 'utf8')).incidents).toEqual([]);
    expect(fs.readdirSync(options.stateRoot)).toEqual(['monitor.json']);
  });

  describe('paired systemd tunnels', () => {
    const first = 'theoremos-test-tunnel.service';
    const second = 'theoremos-test-tunnel-replica.service';
    let clock: number;
    let primary: { invocation: string; connections: number };
    let replica: { invocation: string; connections: number };
    let restart: ReturnType<typeof vi.fn>;
    const tick = async (seconds = 60) => {
      clock += seconds * 1000;
      return monitorOperations(options, dependencies);
    };
    beforeEach(() => {
      snapshot();
      clock = now;
      options.tunnelPrefix = 'theoremos-test';
      options.recoverTunnel = true;
      primary = { invocation: 'a'.repeat(32), connections: 0 };
      replica = { invocation: 'b'.repeat(32), connections: 4 };
      restart = vi.fn(async () => {});
      dependencies.now = () => clock;
      dependencies.tunnelHost = {
        read: vi.fn(async unit => {
          if (unit === first) return { ...primary };
          if (unit === second) return { ...replica };
          throw new Error('unexpected unit');
        }),
        restart: async unit => {
          await restart(unit);
        },
      };
    });

    it('recognizes only an explicit zero connection response as disconnected', () => {
      expect(readyConnections(503, '{"status":503,"readyConnections":0}')).toBe(0);
      expect(readyConnections(200, '{"status":200,"readyConnections":4}')).toBe(4);
      for (const body of [
        '{}',
        'not json',
        '{"status":503,"readyConnections":0}',
        '{"status":200,"readyConnections":0}',
        '{"status":200,"readyConnections":-1}',
        '{"status":200,"readyConnections":"4"}',
      ])
        expect(() => readyConnections(200, body)).toThrow();
      expect(() => readyConnections(503, '{"status":503,"readyConnections":1}')).toThrow();
    });
    it('reports a hidden outage, confirms only the disconnected unit and verifies on the next sample', async () => {
      expect(await tick()).toMatchObject({
        healthy: false,
        incidents: ['tunnel_primary_disconnected'],
        publicHealth: { ok: true },
        tunnels: { primary: { connections: 0, zeroChecks: 1 }, replica: { connections: 4 } },
      });
      await tick();
      expect(restart).not.toHaveBeenCalled();
      expect(await tick()).toMatchObject({ tunnels: { recovery: { target: 'primary', result: 'requested' } } });
      expect(restart.mock.calls).toEqual([[first]]);
      expect(dependencies.tunnelHost!.read).toHaveBeenCalledTimes(8);
      primary = { invocation: 'c'.repeat(32), connections: 4 };
      expect(await tick()).toMatchObject({ healthy: true, incidents: [], tunnels: { primary: { zeroChecks: 0 } } });
      replica.connections = 0;
      await tick();
      await tick();
      expect(await tick()).toMatchObject({ tunnels: { recovery: { target: 'replica', result: 'cooldown' } } });
      expect(restart.mock.calls).toEqual([[first]]);
      await tick(1801);
      await tick();
      await tick();
      expect(restart.mock.calls).toEqual([[first], [second]]);
    });
    it('starts the count again after rapid calls, long gaps, recovery or process replacement', async () => {
      await tick();
      await tick();
      const reset = { tunnels: { primary: { zeroChecks: 1 } } };
      expect(await tick(2)).toMatchObject(reset);
      expect(await tick(180)).toMatchObject(reset);
      await tick();
      primary.invocation = 'c'.repeat(32);
      expect(await tick()).toMatchObject(reset);
      primary.connections = 1;
      await tick();
      primary.connections = 0;
      expect(await tick()).toMatchObject(reset);
      expect(restart).not.toHaveBeenCalled();
    });
    it('treats failed and ambiguous probes as unavailable and redacts diagnostics', async () => {
      dependencies.tunnelHost!.read = async () => {
        throw new Error('private connector data');
      };
      await tick();
      await tick();
      const r = await tick();
      expect(r.incidents).toEqual(['tunnel_primary_unavailable', 'tunnel_replica_unavailable']);
      expect(r.tunnels?.primary).toMatchObject({ connections: null, zeroChecks: 0 });
      expect(JSON.stringify(r)).not.toContain('private connector data');
      expect(restart).not.toHaveBeenCalled();
    });
    it.each([
      'read-only',
      'both down',
      'weak peer',
      'public error',
      'public maintenance',
      'maintenance',
      'backup',
      'lease',
      'paused',
      'unhealthy web',
    ])('leaves both units alone with %s', async reason => {
      await tick();
      await tick();
      if (reason === 'read-only') options.recoverTunnel = false;
      if (reason === 'both down') replica.connections = 0;
      if (reason === 'weak peer') replica.connections = 1;
      if (reason === 'public error') dependencies.fetch = vi.fn(async () => new Response('{}', { status: 503 }));
      if (reason === 'public maintenance')
        dependencies.fetch = vi.fn(
          async () => new Response(JSON.stringify({ ok: true, ready: true, maintenance: true })),
        );
      if (reason === 'maintenance') status.maintenance = true;
      if (reason === 'backup') fs.writeFileSync(path.join(options.stateRoot, 'backup-work.json'), '{}');
      if (reason === 'lease') lease({ startedAt: new Date(clock).toISOString() });
      if (reason === 'paused') inspected.paused = true;
      if (reason === 'unhealthy web') status.ready = false;
      expect(await tick()).toMatchObject({ tunnels: { recovery: { result: 'blocked' } } });
      expect(restart).not.toHaveBeenCalled();
    });
    it.each(['peer lost', 'peer changed', 'reconnected', 'target replaced'])(
      'cancels recovery when the last check sees %s',
      async reason => {
        await tick();
        await tick();
        let reads = 0;
        dependencies.tunnelHost!.read = async unit => {
          if (++reads === 3) {
            if (reason === 'peer lost') replica.connections = 0;
            if (reason === 'peer changed') replica.invocation = 'e'.repeat(32);
            if (reason === 'reconnected') primary.connections = 4;
            if (reason === 'target replaced') primary.invocation = 'c'.repeat(32);
          }
          return unit === first ? { ...primary } : { ...replica };
        };
        expect(await tick()).toMatchObject({ tunnels: { recovery: { result: 'changed' } } });
        expect(restart).not.toHaveBeenCalled();
      },
    );
    it('reserves the cooldown before a restart whose result is unknown', async () => {
      restart.mockRejectedValue(new Error('private diagnostic'));
      await tick();
      await tick();
      const result = await tick();
      expect(result.incidents).toContain('tunnel_recovery_failed');
      expect(JSON.stringify(result)).not.toContain('private diagnostic');
      expect(await tick()).toMatchObject({ tunnels: { recovery: { result: 'cooldown' } } });
      expect(restart).toHaveBeenCalledTimes(1);
    });
    it('rejects a missing or unrelated service prefix before contacting systemd', async () => {
      for (const tunnelPrefix of [undefined, '', 'other', 'theoremos*', 'theoremos-test.service', '../theoremos'])
        await expect(monitorOperations({ ...options, tunnelPrefix }, dependencies)).rejects.toThrow(
          'invalid_tunnel_prefix',
        );
      expect(dependencies.tunnelHost!.read).not.toHaveBeenCalled();
    });
    it('exposes the pair through the normal CLI and exits nonzero even when the public site works', async () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      await main(
        [
          '--container',
          options.container,
          '--base-url',
          options.baseUrl,
          '--backup-root',
          options.backupRoot,
          '--state-root',
          options.stateRoot,
          '--tunnel-prefix',
          'theoremos-test',
          '--recover-tunnel',
        ],
        dependencies,
      );
      expect(process.exitCode).toBe(1);
      expect(JSON.parse(log.mock.calls[0][0])).toMatchObject({
        tunnels: { replica: { connections: 4 } },
        incidents: ['tunnel_primary_disconnected'],
      });
    });
  });
});
