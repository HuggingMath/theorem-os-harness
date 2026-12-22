import path from 'node:path';

type Docker = (args: string[]) => string;
type Mount = { Destination: string; Source: string; Type: string };

// Read only the selected run IDs. Never emit account directory names or record contents.
const runRecords = `
const fs = require('node:fs'), path = require('node:path');
const [root, ids] = JSON.parse(process.argv[1]);
if (path.resolve(process.env.THEOREMOS_WEB_DATA_ROOT || '/var/lib/theorem-os') !== root) process.exit(2);
const matches = {};
for (const owner of fs.readdirSync(path.join(root, 'owners'), { withFileTypes: true })) {
  if (!owner.isDirectory()) continue;
  for (const id of ids) {
    const file = path.join(root, 'owners', owner.name, 'runs', id, 'run.json');
    let record;
    try { record = JSON.parse(fs.readFileSync(file, 'utf8')).run; }
    catch (error) { if (error.code === 'ENOENT') continue; throw error; }
    matches[id] = !(id in matches) && record?.id === id && record.status === 'running' ? 'running' : 'present';
  }
}
console.log(JSON.stringify(matches));`;

function inspectService(docker: Docker, service: string, root: string, ids: string[]) {
  const [id, mounts] = docker(['inspect', '--format', '{{.Id}}\t{{json .Mounts}}', service]).trim().split('\t');
  if (!/^[0-9a-f]{64}$/u.test(id)) throw new Error('unknown_service');
  const mount = (JSON.parse(mounts) as Mount[]).find(m => m.Destination === root);
  if (
    !mount ||
    !['volume', 'bind'].includes(mount.Type) ||
    !path.posix.isAbsolute(mount.Source) ||
    mount.Source === '/' ||
    (JSON.parse(mounts) as Mount[]).some(m => m.Destination.startsWith(root + '/'))
  )
    throw new Error('unknown_data_mount');
  const attachments = new Set<string>();
  for (const line of docker(['top', id, '-eo', 'pid,comm,args']).split('\n')) {
    const [pid, command, binary, action, attach, interactive, worker, ...extra] = line.trim().split(/\s+/u);
    if (
      /^\d+$/u.test(pid) &&
      command === 'docker' &&
      path.posix.basename(binary || '') === 'docker' &&
      action === 'start' &&
      attach === '--attach' &&
      interactive === '--interactive' &&
      worker &&
      !extra.length
    )
      attachments.add(worker);
  }
  const records = JSON.parse(docker(['exec', id, 'bun', '-e', runRecords, JSON.stringify([root, ids])])) as Record<
    string,
    string
  >;
  if (!records || typeof records !== 'object' || Array.isArray(records)) throw new Error('unknown_run_records');
  return { id, source: path.posix.normalize(mount.Source), attachments, records };
}

/** Unlabelled research workers only. Any failed inspection leaves all candidates counted. */
export function foreignLegacyResearchWorkers(
  docker: Docker,
  root: string,
  service: string,
  peers: string[],
  workers: Map<string, string>,
): Set<string> {
  const foreign = new Set<string>();
  if (!workers.size || !peers.length) return foreign;
  try {
    const ids = [...workers.keys()].map(name => name.slice('theoremos-web-'.length));
    const local = inspectService(docker, service, root, ids);
    const others = [...new Set(peers)].map(peer => inspectService(docker, peer, root, ids));
    for (const [name, containerId] of workers) {
      const run = name.slice('theoremos-web-'.length);
      if (local.attachments.has(name) || Object.hasOwn(local.records, run)) continue;
      const claims = others.filter(peer => peer.attachments.has(name) || Object.hasOwn(peer.records, run));
      if (claims.length !== 1) continue;
      const [peer] = claims;
      if (peer.id === local.id || !peer.attachments.has(name) || peer.records[run] !== 'running') continue;
      if (
        peer.source === local.source ||
        peer.source.startsWith(local.source + '/') ||
        local.source.startsWith(peer.source + '/')
      )
        continue;
      if (docker(['inspect', '--format', '{{.Id}}', name]).trim() === containerId) foreign.add(name);
    }
    return foreign;
  } catch {
    return new Set();
  }
}
