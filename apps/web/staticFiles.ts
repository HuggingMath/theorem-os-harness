import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type http from 'node:http';
import zlib from 'node:zlib';
import { huggingMathOrigin, readHuggingMathProblem } from './huggingMathProblem';

/**
 * Built workbench files, read once per change and kept in memory with their compressed forms. Text is sent as Brotli or
 * gzip when the browser accepts it. Assets named by content can be reused until they expire.
 * Other files carry an ETag so the next request can pick up a rebuilt file without a restart.
 */
type Entry = { mtimeMs: number; size: number; etag: string; identity: Buffer; br?: Buffer; gzip?: Buffer };
const compressible = new Set(['.html', '.js', '.css', '.svg', '.txt']);
const versionedEntryFile = /^[a-z][a-z0-9-]*\.[a-f0-9]{16}\.(?:js|css)$/u;
const bundledChunk = /^chunks\/[\w-]+-[A-Z0-9]{8}\.js$/u;
// Quality 9 is within 10% of the maximum here at a fraction of its time; the first request after a rebuild pays it once.
const brotli = { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } };
const cache = new Map<string, Entry>();

/** The build's `<file>.br`, only when it still decodes to this file; a stale or broken one is ignored. */
function builtBrotli(file: string, identity: Buffer) {
  try {
    const br = fs.readFileSync(`${file}.br`);
    return zlib.brotliDecompressSync(br).equals(identity) ? br : undefined;
  } catch {
    return undefined;
  }
}

function entry(file: string, extension: string): Entry {
  const stat = fs.statSync(file),
    cached = cache.get(file);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) return cached;
  const identity = fs.readFileSync(file);
  const fresh: Entry = {
    mtimeMs: stat.mtimeMs,
    size: stat.size,
    identity,
    etag: `"${crypto.createHash('sha256').update(identity).digest('base64url').slice(0, 27)}"`,
  };
  // Tiny files gain nothing from an encoding header.
  if (compressible.has(extension) && identity.length > 1024) {
    fresh.br = builtBrotli(file, identity) ?? zlib.brotliCompressSync(identity, brotli);
    fresh.gzip = zlib.gzipSync(identity, { level: 9 });
  }
  cache.set(file, fresh);
  return fresh;
}

/** Choose `br`, then `gzip`, among codings the request accepts with a non-zero q. */
export function acceptedEncoding(header: string | undefined): 'br' | 'gzip' | undefined {
  const accepted = new Map(
    (header ?? '').split(',').map(part => {
      const [name, ...parameters] = part.trim().toLowerCase().split(';');
      const q = parameters.map(item => item.trim()).find(item => item.startsWith('q='));
      return [name!.trim(), q ? Number(q.slice(2)) : 1] as const;
    }),
  );
  const allowed = (name: string) => (accepted.get(name) ?? accepted.get('*') ?? 0) > 0;
  return allowed('br') ? 'br' : allowed('gzip') ? 'gzip' : undefined;
}

/** `file` has already passed the static root and type checks. */
export function sendStatic(
  request: http.IncomingMessage,
  response: http.ServerResponse,
  file: string,
  extension: string,
  contentType: string,
  relative?: string,
) {
  const item = entry(file, extension);
  const encoding = item.br ? acceptedEncoding(request.headers['accept-encoding']) : undefined;
  // Each encoding is its own representation, so it gets its own validator.
  const etag = encoding ? `${item.etag.slice(0, -1)}-${encoding}"` : item.etag;
  // no-transform keeps proxies from rewriting pages; Cloudflare would otherwise inject an analytics script the CSP blocks.
  const immutable =
    relative &&
    (versionedEntryFile.test(relative) ||
      /^assets\/(?:mark|favicon)\.[a-f0-9]{12}\.svg$/u.test(relative) ||
      bundledChunk.test(relative) ||
      relative.startsWith('assets/katex/'));
  const cacheableAsset = relative?.startsWith('assets/');
  const headers: http.OutgoingHttpHeaders = {
    'Content-Type': contentType,
    ETag: etag,
    'Cache-Control': immutable
      ? 'public, max-age=31536000, immutable, no-transform'
      : cacheableAsset
        ? 'public, max-age=86400, stale-while-revalidate=604800, no-transform'
        : 'no-cache, no-transform',
  };
  if (item.br) headers.Vary = 'Accept-Encoding';
  // Proxies that re-encode weaken the tag; the bytes it names are still the same file.
  const matches = String(request.headers['if-none-match'] ?? '')
    .split(',')
    .some(tag => tag.trim().replace(/^W\//u, '') === etag);
  if (matches) {
    response.writeHead(304, headers);
    response.end();
    return;
  }
  const body = encoding === 'br' ? item.br! : encoding === 'gzip' ? item.gzip! : item.identity;
  if (encoding) headers['Content-Encoding'] = encoding;
  headers['Content-Length'] = body.length;
  response.writeHead(200, headers);
  response.end(request.method === 'HEAD' ? undefined : body);
}

function communityPage(file: string, relative: string, queryString: string) {
  const params = new URLSearchParams(queryString);
  const problem = readHuggingMathProblem(params);
  const lang = params.get('lang');
  const kept = new URLSearchParams();
  if (problem) {
    kept.set('communityProblem', problem.id);
    kept.set('communityVersion', String(problem.version));
    if (problem.leanVersion !== undefined) kept.set('communityLean', String(problem.leanVersion));
  }
  if (lang === 'en' || lang === 'zh') kept.set('lang', lang);
  if (!kept.size) return;
  // These links can be followed as soon as the HTML is painted, before the page module runs.
  const query = `?${kept.toString().replaceAll('&', '&amp;')}`;
  let html = entry(file, '.html')
    .identity.toString('utf8')
    .replace('href="guide.html" data-guide', `href="guide.html${query}" data-guide`)
    .replace('href="./" data-workbench', `href="./${query}" data-workbench`);
  if (relative.startsWith('login')) {
    const english = new URLSearchParams(kept);
    english.set('lang', 'en');
    const englishQuery = `?${english.toString().replaceAll('&', '&amp;')}`;
    html = html.replace(
      / (href|data-en-href)="(terms|privacy)\.html(?:\?lang=en)?"/gu,
      (_, attr, page) => ` ${attr}="${page}.html${attr === 'data-en-href' ? englishQuery : query}"`,
    );
  } else if (relative.startsWith('terms') || relative.startsWith('privacy')) {
    html = html.replace('href="./"', `href="./${query}"`).replace('href="privacy.html"', `href="privacy.html${query}"`);
  }
  if (problem && relative.startsWith('login')) {
    const lean = problem.leanVersion;
    const target =
      `${huggingMathOrigin}/problems/${problem.id}/` +
      (lean === undefined ? `files?preview=statement-v${problem.version}#preview` : `formalizations/${lean}`);
    const label =
      lang === 'en' || relative.includes('.en.')
        ? lean === undefined
          ? 'Back to Statement'
          : 'Back to Lean revision'
        : lean === undefined
          ? '返回题面'
          : '返回 Lean 修订';
    html = html.replace(
      /href="https:\/\/huggingmath\.com\/" data-community-return>[^<]*/u,
      `href="${target}" data-community-return>${label} v${lean ?? problem.version}`,
    );
  }
  return html;
}

function localizedPracticePage(file: string, queryString: string) {
  if (new URLSearchParams(queryString).get('lang') !== 'en') return;
  return entry(file, '.html')
    .identity.toString('utf8')
    .replace('<html lang="zh-CN"', '<html lang="en"')
    .replace('<title>研究演练 · TheoremOS</title>', '<title>Research exercise · TheoremOS</title>')
    .replace('跳到主要内容', 'Skip to main content')
    .replace(
      'href="practice.html?lang=en" class="locale-switch" data-practice-language>English</a>',
      'href="practice.html?lang=zh" class="locale-switch" data-practice-language>中文</a>',
    )
    .replace(
      'href="./" class="button" data-practice-home>打开工作台</a>',
      'href="./?lang=en" class="button" data-practice-home>Open the workbench</a>',
    );
}

export function createStaticResponder(root: string) {
  return (request: http.IncomingMessage, response: http.ServerResponse, relative: string) => {
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.lstatSync(file).isFile())
      return '页面不存在，请先运行 bun run build:web。';
    const actual = fs.realpathSync(file);
    const realRoot = fs.realpathSync(root);
    if (!actual.startsWith(realRoot + path.sep)) return '文件不存在。';
    const allowed: Record<string, string> = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.woff2': 'font/woff2',
      '.txt': 'text/plain; charset=utf-8',
    };
    const extension = path.extname(file);
    const classic =
      file.startsWith(path.join(root, 'classics') + path.sep) &&
      actual.startsWith(path.join(realRoot, 'classics') + path.sep);
    const archiveType =
      classic &&
      (extension === '.json'
        ? 'application/json; charset=utf-8'
        : extension === '.lean'
          ? 'text/plain; charset=utf-8'
          : undefined);
    const contentType = allowed[extension] || archiveType;
    if (!contentType) return '文件不存在。';
    if (/^(?:login|guide|terms|privacy|practice)(?:\.en)?\.html$/u.test(relative) && request.url?.includes('?')) {
      const queryString = request.url.slice(request.url.indexOf('?') + 1);
      const html =
        relative === 'practice.html'
          ? localizedPracticePage(file, queryString)
          : communityPage(file, relative, queryString);
      if (html !== undefined) {
        response.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': Buffer.byteLength(html),
          'Cache-Control': 'private, no-store',
        });
        response.end(request.method === 'HEAD' ? undefined : html);
        return;
      }
    }
    sendStatic(request, response, file, extension, contentType, path.relative(root, file).split(path.sep).join('/'));
  };
}
