import { describe, expect, it } from 'vitest';
import { foreignLegacyResearchWorkers } from '../scripts/legacyResearchWorkers';

const run = '37c9a8d8-7f61-4ea7-a515-6bc322d7bf61';
const worker = `theoremos-web-${run}`;
const id = '1'.repeat(64);
const root = '/var/lib/theorem-os';

describe('attribution of legacy research workers', () => {
  it.each([
    ['foreign', true],
    ['local record', false],
    ['local client', false],
    ['unknown', false],
    ['peer record only', false],
    ['peer client only', false],
    ['inactive record', false],
    ['shared data', false],
    ['nested data', false],
    ['multiple claims', false],
    ['inspection failed', false],
    ['replaced worker', false],
  ] as const)('%s', (scenario, excluded) => {
    const peers = scenario === 'multiple claims' ? ['peer', 'second'] : ['peer'];
    const containers: Record<string, string> = { local: 'a'.repeat(64), peer: 'b'.repeat(64), second: 'c'.repeat(64) };
    const docker = (args: string[]) => {
      if (args[0] === 'inspect') {
        const name = args.at(-1)!;
        if (name === worker) return scenario === 'replaced worker' ? '2'.repeat(64) : id;
        const source = name === 'local' || scenario === 'shared data' ? '/data/local' : `/data/${name}`;
        const mounts = [{ Destination: root, Type: 'volume', Source: source }];
        if (scenario === 'nested data') mounts.push({ Destination: root + '/owners', Type: 'bind', Source: '/shared' });
        return containers[name] + '\t' + JSON.stringify(mounts);
      }
      const local = args[1] === containers.local;
      if (args[0] === 'top') {
        const attached = local ? scenario === 'local client' : !['unknown', 'peer record only'].includes(scenario);
        return 'PID COMMAND COMMAND\n' + (attached ? `234 docker docker start --attach --interactive ${worker}` : '');
      }
      if (args[0] !== 'exec' || scenario === 'inspection failed') throw new Error('inspection failed');
      const recorded = local ? scenario === 'local record' : !['unknown', 'peer client only'].includes(scenario);
      return JSON.stringify(recorded ? { [run]: scenario === 'inactive record' ? 'present' : 'running' } : {});
    };
    const foreign = foreignLegacyResearchWorkers(docker, root, 'local', peers, new Map([[worker, id]]));
    expect(foreign.has(worker)).toBe(excluded);
  });
});
