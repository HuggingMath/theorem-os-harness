import fs from 'node:fs';
import path from 'node:path';
import { resolve4 } from 'node:dns/promises';
import { request as requestHttps } from 'node:https';
import { isIP } from 'node:net';
import { Readable } from 'node:stream';
import { parse as parseToml } from 'smol-toml';
import { runMathProcess } from '../math/mathProcess';

export const customProviderEnvKey = 'THEOREMOS_CUSTOM_PROVIDER_API_KEY';

export function publicProviderBase(value: string): string {
  const trimmed = value.trim();
  const url = new URL(trimmed);
  if (
    !/^https:\/\/[a-z0-9.-]+(?::443)?(?:\/[A-Za-z0-9._~/-]*)?$/iu.test(trimmed) ||
    trimmed.length > 500 ||
    url.protocol !== 'https:' ||
    url.port ||
    isIP(url.hostname) ||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/u.test(url.hostname) ||
    /\.(?:localhost|internal|local|home|lan|invalid|onion)$/u.test(url.hostname) ||
    /(?:^|\/)\.{1,2}(?:\/|$)/u.test(trimmed) ||
    /\/(?:responses|chat\/completions|models)\/*$/iu.test(url.pathname)
  )
    throw new Error('invalid_public_provider_base');
  return url.href.replace(/\/+$/u, '');
}

export function publicProviderAddress(address: string): boolean {
  if (isIP(address) !== 4) return false;
  const [first, second, third] = address.split('.').map(Number);
  return !(
    first === 0 ||
    first === 10 ||
    first === 127 ||
    first >= 224 ||
    (first === 100 && second >= 64 && second <= 127) ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 &&
      (second === 168 || (second === 0 && (third === 0 || third === 2)) || (second === 88 && third === 99))) ||
    (first === 198 && (second === 18 || second === 19 || (second === 51 && third === 100))) ||
    (first === 203 && second === 0 && third === 113) ||
    address === '168.63.129.16'
  );
}

export async function fetchPublicProvider(endpoint: string, init: RequestInit): Promise<Response> {
  const route = /\/(models|responses)$/u.exec(endpoint);
  if (!route || (init.body != null && typeof init.body !== 'string')) throw new Error('invalid_provider_request');
  const url = new URL(publicProviderBase(endpoint.slice(0, route.index)) + route[0]);
  const signal = init.signal ?? undefined;
  signal?.throwIfAborted();
  const addresses = await resolve4(url.hostname);
  if (!addresses.length || !addresses.every(publicProviderAddress)) throw new Error('non_public_provider');
  signal?.throwIfAborted();
  const headers: Record<string, string> = { host: url.hostname, 'accept-encoding': 'identity' };
  new Headers(init.headers).forEach((value, name) => {
    if (['authorization', 'accept', 'content-type'].includes(name)) headers[name] = value;
  });
  return new Promise<Response>((resolve, reject) => {
    const request = requestHttps(
      {
        hostname: addresses[0],
        servername: url.hostname,
        port: 443,
        agent: false,
        rejectUnauthorized: true,
        method: init.method ?? 'GET',
        path: url.pathname,
        signal,
        headers,
      },
      response => {
        const status = response.statusCode ?? 502;
        if (status < 200 || status > 599 || (status >= 300 && status < 400)) {
          response.destroy();
          reject(new Error('provider_redirect_refused'));
          return;
        }
        const noBody = init.method === 'HEAD' || status === 204 || status === 205;
        if (noBody) response.resume();
        resolve(
          new Response(noBody ? null : (Readable.toWeb(response) as ReadableStream<Uint8Array>), {
            status,
            headers: { 'Content-Type': response.headers['content-type'] ?? 'application/octet-stream' },
          }),
        );
      },
    );
    request.once('error', reject);
    request.setTimeout(180_000, () => request.destroy(new Error('provider_idle_timeout')));
    request.end(init.body);
  });
}

/** Check the provider route without credentials, inference, or a model session. */
export async function checkCodexProviderConnectivity(input: {
  profile: string;
  env: NodeJS.ProcessEnv;
  signal?: AbortSignal;
}): Promise<{ status: 'reachable' | 'unavailable'; httpStatus?: number; diagnostics?: string }> {
  const configFile = path.join(input.profile, 'config.toml');
  const config = fs.existsSync(configFile) ? parseToml(fs.readFileSync(configFile, 'utf8')) : {};
  const providers = config.model_providers;
  const selected =
    providers && typeof providers === 'object' && !Array.isArray(providers) && typeof config.model_provider === 'string'
      ? (providers as Record<string, unknown>)[config.model_provider]
      : undefined;
  const provider =
    selected && typeof selected === 'object' && !Array.isArray(selected)
      ? (selected as Record<string, unknown>)
      : undefined;
  const base = provider && typeof provider.base_url === 'string' ? provider.base_url : 'https://api.openai.com/v1';
  const endpoint = new URL(base);
  if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password || endpoint.search)
    return {
      status: 'unavailable',
      diagnostics: 'Provider connectivity check requires an HTTP(S) base URL without credentials or query parameters.',
    };
  endpoint.pathname = endpoint.pathname.replace(/\/$/u, '') + '/models';
  endpoint.hash = '';
  if (provider?.env_key === customProviderEnvKey) {
    try {
      const deadline = AbortSignal.timeout(8000);
      const signal = input.signal ? AbortSignal.any([input.signal, deadline]) : deadline;
      const response = await fetchPublicProvider(endpoint.href, { method: 'HEAD', signal });
      return { status: 'reachable', httpStatus: response.status };
    } catch {
      return { status: 'unavailable' };
    }
  }
  const result = await runMathProcess(
    '/usr/bin/curl',
    [
      '--head',
      '--silent',
      '--output',
      '/dev/null',
      '--connect-timeout',
      '3',
      '--max-time',
      '8',
      '--write-out',
      '%{http_code}',
      endpoint.href,
    ],
    { cwd: process.cwd(), env: input.env, signal: input.signal, timeoutMs: 10_000 },
  );
  const httpStatus = Number(result.stdout.trim());
  if (result.exitCode === 0 && httpStatus >= 100 && httpStatus <= 599 && httpStatus !== 407)
    return { status: 'reachable', httpStatus };
  return {
    status: 'unavailable',
    ...(httpStatus > 0 ? { httpStatus } : {}),
    diagnostics:
      httpStatus === 407
        ? 'Provider proxy requires authentication.'
        : `Provider connection failed (curl exit ${result.exitCode ?? 'unavailable'}). Check the proxy on this host and the route to the configured provider.`,
  };
}
