/// <reference types="bun-types/html-rewriter" />
import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';

// Check maintained guides even when running from a source archive without Git metadata.
const requested = process.argv.slice(2);
const pages = requested.length
  ? requested
  : fs.globSync(
      [
        '*.md',
        '.github/**/*.md',
        'LICENSES/*.md',
        'docs/**/*.md',
        'examples/**/*.md',
        'research/*.md',
        'resources/**/*.md',
        'scripts/**/*.md',
        'skills/**/*.md',
        'theoremos-review/**/*.md',
      ],
      { exclude: ['examples/imo2026/results/**'] },
    );

type Guide = { anchors: Set<string>; links: string[] };
const guides = new Map<string, Guide>();

function readGuide(file: string): Guide {
  const cached = guides.get(file);
  if (cached) return cached;
  const anchors = new Set<string>();
  const links: string[] = [];
  const headings = new Set<string>();
  let heading = '';
  // Render first so fenced examples stay literal and HTML navigation in the READMEs is checked too.
  const html = marked.parse(fs.readFileSync(file, 'utf8'), { async: false });
  new HTMLRewriter()
    .on('a[href], img[src]', {
      element(element) {
        links.push(element.getAttribute(element.tagName === 'a' ? 'href' : 'src')!);
      },
    })
    .on('[id], a[name]', {
      element(element) {
        for (const key of ['id', 'name']) {
          const value = element.getAttribute(key);
          if (value) anchors.add(value);
        }
      },
    })
    .on('h1, h2, h3, h4, h5, h6', {
      element(element) {
        heading = '';
        element.onEndTag(() => {
          const base = heading
            .toLowerCase()
            .replace(/&(?:amp|lt|gt|quot|#39);|[^\p{L}\p{M}\p{N}_ -]/gu, '')
            .replaceAll(' ', '-');
          let slug = base;
          for (let suffix = 1; headings.has(slug); suffix++) slug = base + '-' + suffix;
          headings.add(slug);
          anchors.add(slug);
        });
      },
      text(chunk) {
        heading += chunk.text;
      },
    })
    .transform(html);
  const guide = { anchors, links };
  guides.set(file, guide);
  return guide;
}

function checkLink(page: string, href: string) {
  const hash = href.indexOf('#');
  const file = href.split(/[?#]/, 1)[0];
  const target = file ? path.resolve(path.dirname(page), decodeURIComponent(file)) : path.resolve(page);
  const stat = fs.statSync(target, { throwIfNoEntry: false });
  if (!stat) throw new Error('missing link target');
  if (hash === -1 || hash === href.length - 1) return;
  const guide = stat.isDirectory() ? path.join(target, 'README.md') : target;
  if (!guide.endsWith('.md')) return;
  const fragment = decodeURIComponent(href.slice(hash + 1));
  if (!fs.existsSync(guide) || !readGuide(guide).anchors.has(fragment)) throw new Error('missing section');
}

let checked = 0;
for (const page of pages) {
  for (const href of readGuide(path.resolve(page)).links) {
    if (!href || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) continue;
    checked++;
    try {
      checkLink(page, href);
    } catch (error) {
      console.error(`${page}: ${error instanceof Error ? error.message : error}: ${href}`);
      process.exitCode = 1;
    }
  }
}
console.log(`Checked ${checked} local references in ${pages.length} Markdown files.`);
