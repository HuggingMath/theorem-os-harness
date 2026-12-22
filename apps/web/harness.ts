import { canonicalMathJson, mathDigest } from '../../src/math/mathRuntimeIo';
import type { WebProvider, WebRunInput, WebWorkerProvider } from './shared';

export const customProviderId = (baseUrl: string) => `byok-${mathDigest(baseUrl).slice(0, 32)}`;
export const isCustomProvider = (id: string) => /^byok-[a-f0-9]{32}$/u.test(id);

export function publicWebProvider({ id, name, baseUrl, harness }: WebProvider): WebProvider {
  return { id, name, baseUrl, ...(harness ? { harness } : {}), ...(isCustomProvider(id) ? { custom: true } : {}) };
}

export function webProviderExecutionDigest(provider: WebWorkerProvider): string {
  return mathDigest(
    canonicalMathJson({
      harness: provider.harness ?? 'codex',
      execution: provider.execution ?? null,
      baseUrl: provider.baseUrl,
    }),
  );
}

export function webHarnessResearchError(
  provider: WebWorkerProvider,
  input: Pick<WebRunInput, 'effort'>,
): string | undefined {
  if (provider.harness && provider.harness !== 'codex') return '此版本只支持 Codex 执行器。';
  if (input.effort === 'none') return '当前执行器不支持所选推理强度。';
}
