/** Linux host checks for the two systemd-managed cloudflared connectors. */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const roles = ['primary', 'replica'] as const;
type Role = (typeof roles)[number];
type Reading = { invocation: string; connections: number };
export type TunnelHost = {
  read: (unit: string) => Promise<Reading>;
  restart: (unit: string) => Promise<void>;
};

// The metrics port is selected at startup and can change on every restart. Only use a listener
// owned by this service's MainPID, even if unrelated cloudflared processes share the host.
function metricsPort(pid: number) {
  const base = '/proc/' + pid;
  // A stable cloudflared symlink can point at a versioned executable.
  if (!/^cloudflared(?:-[0-9]{4}[.][0-9]+[.][0-9]+)?$/.test(path.basename(fs.readlinkSync(base + '/exe'))))
    throw new Error('unexpected_tunnel_process');
  const sockets = new Set<string>();
  for (const fd of fs.readdirSync(base + '/fd')) {
    try {
      sockets.add(fs.readlinkSync(base + '/fd/' + fd));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  const ports: number[] = [];
  for (const line of fs.readFileSync(base + '/net/tcp', 'utf8').split('\n')) {
    const fields = line.trim().split(/\s+/);
    if (fields[3] === '0A' && fields[1].startsWith('0100007F:') && sockets.has('socket:[' + fields[9] + ']'))
      ports.push(parseInt(fields[1].slice(9), 16));
  }
  if (ports.length !== 1 || !ports[0]) throw new Error('ambiguous_tunnel_metrics');
  return ports[0];
}

export function readyConnections(status: number | undefined, body: string) {
  const data = JSON.parse(body);
  const count = data?.readyConnections;
  if (!Number.isSafeInteger(count) || count < 0 || status !== data.status || status !== (count === 0 ? 503 : 200))
    throw new Error('invalid_tunnel_readiness');
  return count as number;
}

function probe(port: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const request = http.get(
      { host: '127.0.0.1', port, path: '/ready', agent: false, signal: AbortSignal.timeout(2000) },
      response => {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', chunk => {
          body += chunk;
          if (body.length > 4096) response.destroy(new Error('unexpected_tunnel_response'));
        });
        response.on('error', reject);
        response.on('end', () => {
          try {
            resolve(readyConnections(response.statusCode, body));
          } catch (error) {
            reject(error);
          }
        });
      },
    );
    request.on('error', reject);
  });
}

const systemctl = (...args: string[]) =>
  exec('/usr/bin/systemctl', ['--user', ...args], { timeout: 2500, maxBuffer: 8192 });
async function instance(unit: string) {
  const properties = 'MainPID,InvocationID,ActiveState,SubState,NeedDaemonReload,Job,UnitFileState';
  const { stdout } = await systemctl('show', '--all', '--property=' + properties, unit);
  const info = Object.fromEntries(
    stdout
      .trim()
      .split('\n')
      .map(line => line.split('=')),
  );
  if (
    info.ActiveState !== 'active' ||
    info.SubState !== 'running' ||
    info.NeedDaemonReload !== 'no' ||
    info.Job !== '' ||
    info.UnitFileState !== 'enabled' ||
    !/^[a-f0-9]{32}$/.test(info.InvocationID) ||
    !/^[1-9][0-9]*$/.test(info.MainPID)
  )
    throw new Error('tunnel_unit_unavailable');
  return { pid: Number(info.MainPID), invocation: info.InvocationID };
}
const systemHost: TunnelHost = {
  async read(unit) {
    const before = await instance(unit);
    const connections = await probe(metricsPort(before.pid));
    const after = await instance(unit);
    if (before.invocation !== after.invocation || before.pid !== after.pid) throw new Error('tunnel_changed');
    return { invocation: before.invocation, connections };
  },
  async restart(unit) {
    // Respect manual stops and conflicting systemd jobs. The next check verifies the result.
    await systemctl('--no-block', '--job-mode=fail', 'try-restart', unit);
  },
};

function previousReport(root: string) {
  try {
    const report = JSON.parse(fs.readFileSync(path.join(root, 'monitor.json'), 'utf8'));
    if (report?.schema === 'theorem-os.operations-monitor.v1') return report;
  } catch {
    // A missing or unreadable sample breaks the consecutive failure count.
  }
}

// The monitor runs under flock. Charge the shared cooldown before systemctl, including ambiguous failures.
function reserveRecovery(root: string, now: number) {
  const file = path.join(root, 'tunnel-recovery.time');
  const previous = fs.lstatSync(file, { throwIfNoEntry: false });
  if (previous) {
    if (!previous.isFile() || previous.nlink !== 1) throw new Error('invalid_recovery_marker');
    if (now - previous.mtimeMs < 30 * 60_000) return false;
  } else {
    fs.writeFileSync(file, '', { mode: 0o600, flag: 'wx' });
  }
  fs.utimesSync(file, new Date(now), new Date(now));
  return true;
}

export async function inspectTunnels(
  prefix: string,
  stateRoot: string,
  now: number,
  allowRecovery: boolean,
  host: TunnelHost = systemHost,
) {
  const units = { primary: prefix + '-tunnel.service', replica: prefix + '-tunnel-replica.service' };
  const previous = previousReport(stateRoot);
  const elapsed = now - Date.parse(previous?.checkedAt);
  async function sample(role: Role) {
    try {
      const current = await host.read(units[role]);
      const prior = previous?.tunnels?.[role];
      const continuous =
        elapsed >= 45_000 &&
        elapsed <= 125_000 &&
        prior?.invocation === current.invocation &&
        prior.connections === 0 &&
        Number.isInteger(prior.zeroChecks) &&
        prior.zeroChecks >= 1 &&
        prior.zeroChecks <= 3;
      const zeroChecks = current.connections === 0 ? Math.min(3, continuous ? prior.zeroChecks + 1 : 1) : 0;
      return { ...current, zeroChecks };
    } catch {
      return { invocation: null, connections: null, zeroChecks: 0 };
    }
  }
  const [primary, replica] = await Promise.all(roles.map(sample));
  const pair = { primary, replica };
  const incidents = roles
    .filter(role => !pair[role].connections)
    .map(role => 'tunnel_' + role + (pair[role].connections === null ? '_unavailable' : '_disconnected'));
  const target = roles.find(role => pair[role].zeroChecks === 3);
  const recover = async (role: Role) => {
    const peer = role === 'primary' ? 'replica' : 'primary';
    if (!allowRecovery || (pair[peer].connections ?? 0) < 2) return 'blocked';
    try {
      const [healthy, failed] = await Promise.all([host.read(units[peer]), host.read(units[role])]);
      if (
        healthy.connections < 2 ||
        healthy.invocation !== pair[peer].invocation ||
        failed.invocation !== pair[role].invocation ||
        failed.connections !== 0 ||
        healthy.invocation === failed.invocation
      )
        return 'changed';
      if (['backup-lease.json', 'backup-work.json'].some(name => fs.existsSync(path.join(stateRoot, name))))
        return 'blocked';
      if (!reserveRecovery(stateRoot, now)) return 'cooldown';
      await host.restart(units[role]);
      return 'requested';
    } catch {
      incidents.push('tunnel_recovery_failed');
      return 'failed';
    }
  };
  const recovery = target ? { target, result: await recover(target) } : undefined;
  return { incidents, tunnels: { ...pair, ...(recovery ? { recovery } : {}) } };
}
