import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { acceptedEncoding, createStaticResponder } from '../apps/web/staticFiles';

let directory = '',
  server: http.Server,
  origin = '';
const script = 'console.log("workbench");\n'.repeat(400);
beforeAll(async () => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'theoremos-static-test-'));
  fs.writeFileSync(path.join(directory, 'app.js'), script);
  fs.writeFileSync(path.join(directory, 'font.woff2'), Buffer.alloc(4096, 7));
  fs.writeFileSync(path.join(directory, 'tiny.svg'), '<svg/>');
  const serve = createStaticResponder(directory);
  server = http.createServer((request, response) => {
    const missing = serve(request, response, new URL(request.url!, 'http://x').pathname.slice(1));
    if (missing) {
      response.writeHead(404);
      response.end(missing);
    }
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
afterAll(async () => {
  await new Promise(resolve => server.close(resolve));
  fs.rmSync(directory, { recursive: true, force: true });
});
const get = (name: string, headers: Record<string, string> = {}, method = 'GET') =>
  new Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }>((resolve, reject) => {
    http
      .request(`${origin}/${name}`, { method, headers }, response => {
        const chunks: Buffer[] = [];
        response.on('data', chunk => chunks.push(chunk));
        response.on('end', () =>
          resolve({ status: response.statusCode!, headers: response.headers, body: Buffer.concat(chunks) }),
        );
      })
      .on('error', reject)
      .end();
  });

describe('static workbench files', () => {
  it.each([
    { login: 'login.html', lang: 'zh', lean: '' },
    { login: 'login.en.html', lang: 'en', lean: '&communityLean=1' },
  ])('preserves the community version across legal pages in $lang', async ({ login, lang, lean }) => {
    const suffix = lang === 'en' ? '.en.html' : '.html';
    const query = `communityProblem=res_0607bc5d24d83c663d6abe16&communityVersion=1${lean}&lang=${lang}`;
    const escaped = query.replaceAll('&', '&amp;');
    for (const page of ['terms', 'privacy']) {
      const href = `${page}.html${lang === 'en' ? '?lang=en' : ''}`;
      fs.writeFileSync(path.join(directory, login), `<a href="${href}" data-en-href="${page}.html?lang=en">`);
      const loginPage = await get(`${login}?${query}&unused=discard`);
      expect(loginPage.body.toString()).toContain(`href="${page}.html?${escaped}"`);
      expect(loginPage.body.toString()).toContain(
        `data-en-href="${page}.html?${escaped.replace(/lang=zh$/, 'lang=en')}"`,
      );
      const doc = page + suffix;
      fs.writeFileSync(path.join(directory, doc), '<a href="./">Workbench</a><a href="privacy.html">Privacy</a>');
      const legal = await get(`${doc}?${query}`);
      expect(legal.body.toString()).toContain(`href="./?${escaped}"`);
      if (page === 'terms') expect(legal.body.toString()).toContain(`href="privacy.html?${escaped}"`);
      expect((await get(doc)).body.toString()).toContain('href="./"');
    }
  });

  it('keeps the requested statement or Lean revision through login and the guide before scripts run', async () => {
    const id = 'res_0123456789abcdef01234567';
    const login =
      '<a href="https://huggingmath.com/" data-community-return>HuggingMath</a><a href="guide.html" data-guide>Guide</a>';
    fs.writeFileSync(path.join(directory, 'login.html'), login);
    fs.writeFileSync(path.join(directory, 'guide.html'), '<a class="button" href="./" data-workbench>Open</a>');
    const plain = await get('login.html');
    for (const [suffix, target] of [
      ['&lang=en', 'files?preview=statement-v1#preview'],
      ['&communityLean=3&lang=zh', 'formalizations/3'],
    ] as const) {
      const query = '?communityProblem=' + id + '&communityVersion=1' + suffix;
      const escaped = query.replaceAll('&', '&amp;');
      const page = await get('login.html' + query + '&other=discard', {
        'If-None-Match': plain.headers.etag!,
        'Accept-Encoding': 'br',
      });
      expect(page.status).toBe(200);
      expect(page.headers['cache-control']).toBe('private, no-store');
      expect(page.body.toString()).toContain('href="https://huggingmath.com/problems/' + id + '/' + target + '"');
      expect(page.body.toString()).toContain('href="guide.html' + escaped + '"');
      const guide = await get('guide.html' + query);
      expect(guide.body.toString()).toContain('href="./' + escaped + '"');
      const head = await get('login.html' + query, {}, 'HEAD');
      expect(head.body.length).toBe(0);
      expect(Number(head.headers['content-length'])).toBe(page.body.length);
    }
    expect((await get('login.html?communityProblem=' + id + '&communityVersion=0')).body.toString()).toBe(login);
    expect((await get('login.html')).body.toString()).toBe(login);
  });

  it('picks br before gzip and honours q=0', () => {
    expect(acceptedEncoding('gzip, deflate, br')).toBe('br');
    expect(acceptedEncoding('gzip;q=1.0, br;q=0')).toBe('gzip');
    expect(acceptedEncoding('identity')).toBeUndefined();
    expect(acceptedEncoding('*')).toBe('br');
    expect(acceptedEncoding('*;q=0, gzip')).toBe('gzip');
    expect(acceptedEncoding(undefined)).toBeUndefined();
  });

  it('compresses text, revalidates with a per-encoding ETag and answers 304', async () => {
    const br = await get('app.js', { 'Accept-Encoding': 'br, gzip' });
    expect(br.status).toBe(200);
    expect(br.headers['content-encoding']).toBe('br');
    expect(br.headers.vary).toBe('Accept-Encoding');
    expect(br.headers['cache-control']).toBe('no-cache, no-transform');
    expect(zlib.brotliDecompressSync(br.body).toString()).toBe(script);
    expect(Number(br.headers['content-length'])).toBe(br.body.length);
    const gzip = await get('app.js', { 'Accept-Encoding': 'gzip' });
    expect(zlib.gunzipSync(gzip.body).toString()).toBe(script);
    const plain = await get('app.js');
    expect(plain.headers['content-encoding']).toBeUndefined();
    expect(plain.body.toString()).toBe(script);
    expect(new Set([br.headers.etag, gzip.headers.etag, plain.headers.etag]).size).toBe(3);
    const again = await get('app.js', { 'Accept-Encoding': 'br', 'If-None-Match': `W/${br.headers.etag}` });
    expect(again.status).toBe(304);
    expect(again.body.length).toBe(0);
    // A validator for another encoding does not stand in for this one.
    expect((await get('app.js', { 'Accept-Encoding': 'br', 'If-None-Match': plain.headers.etag! })).status).toBe(200);
  });

  it('leaves binary and tiny files unencoded, and HEAD has no body', async () => {
    const font = await get('font.woff2', { 'Accept-Encoding': 'br' });
    expect(font.headers['content-encoding']).toBeUndefined();
    expect(font.headers.vary).toBeUndefined();
    expect(font.body.length).toBe(4096);
    expect((await get('tiny.svg', { 'Accept-Encoding': 'br' })).headers['content-encoding']).toBeUndefined();
    const head = await get('app.js', { 'Accept-Encoding': 'br' }, 'HEAD');
    expect(head.status).toBe(200);
    expect(head.body.length).toBe(0);
    expect(Number(head.headers['content-length'])).toBeGreaterThan(0);
  });

  it("sends the build's Brotli file only while it still matches", async () => {
    const name = 'built.js',
      file = path.join(directory, name),
      body = 'console.log("built");\n'.repeat(300);
    fs.writeFileSync(file, body);
    // Any valid encoding of the same bytes works; quality 1 makes it recognisably different from the server's own.
    const built = zlib.brotliCompressSync(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 1 } });
    fs.writeFileSync(`${file}.br`, built);
    expect((await get(name, { 'Accept-Encoding': 'br' })).body.equals(built)).toBe(true);
    // The file changed after the build: the old .br is ignored and the server compresses the new bytes itself.
    const changed = body.replace('built', 'edited');
    fs.writeFileSync(file, changed);
    fs.utimesSync(file, new Date(), new Date(Date.now() + 5000));
    const fresh = await get(name, { 'Accept-Encoding': 'br' });
    expect(fresh.body.equals(built)).toBe(false);
    expect(zlib.brotliDecompressSync(fresh.body).toString()).toBe(changed);
  });

  it('serves a rebuilt file on the next request', async () => {
    const before = await get('app.js');
    fs.writeFileSync(path.join(directory, 'app.js'), 'console.log("rebuilt");');
    fs.utimesSync(path.join(directory, 'app.js'), new Date(), new Date(Date.now() + 5000));
    const after = await get('app.js', { 'If-None-Match': before.headers.etag! });
    expect(after.status).toBe(200);
    expect(after.body.toString()).toBe('console.log("rebuilt");');
    fs.writeFileSync(path.join(directory, 'app.js'), script);
  });

  it('caches static assets at edges while keeping HTML uncached', async () => {
    const katex = path.join(directory, 'assets/katex/katex.min.css');
    const hashedMark = path.join(directory, 'assets/mark.0123456789ab.svg');
    const hashedFavicon = path.join(directory, 'assets/favicon.0123456789ab.svg');
    const font = path.join(directory, 'assets/fonts/NotoSansSC-ui.woff2');
    const html = path.join(directory, 'index.html');
    fs.mkdirSync(path.dirname(katex), { recursive: true });
    fs.mkdirSync(path.dirname(font), { recursive: true });
    fs.writeFileSync(katex, 'body{}');
    fs.writeFileSync(hashedMark, '<svg/>');
    fs.writeFileSync(hashedFavicon, '<svg/>');
    fs.writeFileSync(font, Buffer.alloc(64, 1));
    fs.writeFileSync(html, '<!doctype html>');
    const katexRes = await fetch(`${origin}/assets/katex/katex.min.css`);
    const markRes = await fetch(`${origin}/assets/mark.0123456789ab.svg`);
    const faviconRes = await fetch(`${origin}/assets/favicon.0123456789ab.svg`);
    const fontRes = await fetch(`${origin}/assets/fonts/NotoSansSC-ui.woff2`);
    const htmlRes = await fetch(`${origin}/index.html`);
    expect(katexRes.headers.get('cache-control')).toBe('public, max-age=31536000, immutable, no-transform');
    expect(markRes.headers.get('cache-control')).toBe('public, max-age=31536000, immutable, no-transform');
    expect(faviconRes.headers.get('cache-control')).toBe('public, max-age=31536000, immutable, no-transform');
    expect(fontRes.headers.get('cache-control')).toBe(
      'public, max-age=86400, stale-while-revalidate=604800, no-transform',
    );
    expect(htmlRes.headers.get('cache-control')).toBe('no-cache, no-transform');
  });

  it('localizes the initial practice.html shell when lang=en is requested', async () => {
    const file = path.join(directory, 'practice.html');
    fs.writeFileSync(
      file,
      '<!doctype html><html lang="zh-CN"><head><title>研究演练 · TheoremOS</title></head>' +
        '<body><a class="skip-link" href="#main">跳到主要内容</a>' +
        '<a href="practice.html?lang=en" class="locale-switch" data-practice-language>English</a>' +
        '<a href="./" class="button" data-practice-home>打开工作台</a></body></html>',
    );
    const english = await get('practice.html?lang=en');
    expect(english.status).toBe(200);
    expect(english.headers['cache-control']).toBe('private, no-store');
    const englishHtml = english.body.toString();
    expect(englishHtml).toContain('<html lang="en">');
    expect(englishHtml).toContain('<title>Research exercise · TheoremOS</title>');
    expect(englishHtml).toContain('Skip to main content');
    expect(englishHtml).toContain('href="practice.html?lang=zh" class="locale-switch" data-practice-language>中文</a>');
    expect(englishHtml).toContain('href="./?lang=en" class="button" data-practice-home>Open the workbench</a>');
    const chinese = await get('practice.html?lang=zh');
    expect(chinese.body.toString()).toContain('<title>研究演练 · TheoremOS</title>');
    expect(chinese.headers['cache-control']).toBe('no-cache, no-transform');
  });
});
