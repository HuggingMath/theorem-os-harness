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
      ],
      { exclude: ['examples/imo2026/results/**'] },
    );
let checked = 0;
for (const page of pages) {
  const tokens = marked.lexer(fs.readFileSync(page, 'utf8'));
  marked.walkTokens(tokens, token => {
    if (token.type !== 'link' && token.type !== 'image') return;
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(token.href)) return;
    const file = token.href.split(/[?#]/, 1)[0];
    if (!file) return;
    checked++;
    if (!fs.existsSync(path.resolve(path.dirname(page), decodeURIComponent(file)))) {
      console.error(`${page}: missing link target: ${token.href}`);
      process.exitCode = 1;
    }
  });
}
console.log(`Checked ${checked} local Markdown file references in ${pages.length} guides.`);
