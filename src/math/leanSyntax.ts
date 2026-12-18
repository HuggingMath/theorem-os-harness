export const MAX_LEAN_EXPECTED_TYPE_BYTES = 24_000;

export function mathConstructionImports(source: string): string[] {
  return mathConstructionImportSpans(source).map(span => span.name);
}

export function mathConstructionImportSpans(source: string): { name: string; start: number; end: number }[] {
  return mathConstructionHeader(source).imports;
}

export function projectImportSpans(source: string) {
  return mathConstructionHeader(source, true).imports;
}

export function mathConstructionHeader(
  source: string,
  project = false,
): {
  directivesEnd: number;
  imports: { name: string; start: number; end: number }[];
} {
  let offset = 0,
    tokenStart = 0;
  const identifier = project
    ? /^(?:[\p{L}_][\p{L}\p{M}\p{N}_'?!]*|«[^»\n]+»)(?:\.(?:[\p{L}_][\p{L}\p{M}\p{N}_'?!]*|«[^»\n]+»))*/u
    : /^(?:[\p{L}_][\p{L}\p{M}\p{N}_']*|«[^»\n]+»)(?:\.(?:[\p{L}_][\p{L}\p{M}\p{N}_']*|«[^»\n]+»))*/u;
  const next = (sameLine = false): string | undefined => {
    for (;;) {
      while (offset < source.length && (sameLine ? /[^\S\r\n]/u : /\s/u).test(source[offset]!)) offset++;
      if (sameLine && (source[offset] === '\r' || source[offset] === '\n')) break;
      if (source.startsWith('--', offset)) {
        const end = source.indexOf('\n', offset);
        offset = end < 0 ? source.length : end;
      } else if (source.startsWith('/-', offset)) {
        if (project && (source.startsWith('/-!', offset) || source.startsWith('/--', offset))) break;
        let depth = 1;
        offset += 2;
        while (offset < source.length && depth) {
          if (source.startsWith('/-', offset)) {
            depth++;
            offset += 2;
          } else if (source.startsWith('-/', offset)) {
            depth--;
            offset += 2;
          } else offset++;
        }
        if (depth) throw new Error('math_construction_unclosed_header_comment');
      } else break;
    }
    const token = source.slice(offset).match(identifier)?.[0];
    tokenStart = offset;
    if (token) offset += token.length;
    return token;
  };
  const imports: { name: string; start: number; end: number }[] = [];
  const boundaries = new Set([
    'import',
    'public',
    'private',
    'meta',
    'namespace',
    'section',
    'end',
    'theorem',
    'lemma',
    'def',
    'example',
    'abbrev',
    'opaque',
    'instance',
    'inductive',
    'structure',
    'class',
    'axiom',
    'constant',
    'variable',
    'universe',
    'open',
    'export',
    'set_option',
    'attribute',
    'noncomputable',
    'unsafe',
    'syntax',
    'macro',
    'elab',
    'notation',
    'infix',
    'infixl',
    'infixr',
    'prefix',
    'postfix',
    'initialize',
    'builtin_initialize',
  ]);
  if (project && source.startsWith('\uFEFF')) return { directivesEnd: 0, imports };
  if (project) boundaries.delete('lemma');
  let token = next(),
    directivesEnd = 0;
  while (token === 'prelude' || token === 'module') {
    const nextToken = next(true);
    directivesEnd = tokenStart;
    token = nextToken ?? next();
  }
  while (token === 'import' || token === 'public' || token === 'private' || token === 'meta') {
    while (token === 'public' || (!project && token === 'private') || token === 'meta') token = next();
    if (token !== 'import') break;
    token = next();
    if (project && token === 'all') token = next();
    if (!token || boundaries.has(token)) throw new Error('math_construction_invalid_import');
    while (token && !boundaries.has(token)) {
      imports.push({ name: token, start: tokenStart, end: tokenStart + token.length });
      token = next();
      if (project) break;
    }
  }
  return { directivesEnd, imports };
}

export const localModuleFile = (name: string): string => {
  const parts = (name.match(/«[^»]+»|[^.]+/gu) ?? []).map(part => part.replaceAll('«', '').replaceAll('»', ''));
  if (parts.some(part => !part || part === '.' || part === '..' || /[/\\\0]/u.test(part)))
    throw new Error('math_local_module_import_invalid');
  return `${parts.join('/')}.lean`;
};

/** Ordinary unquoted declaration names, consistent with the source inspector. */
export const isSimpleLeanName = (value: unknown): value is string =>
  typeof value === 'string' && /^[\p{L}_][\p{L}\p{M}\p{N}_'?!]*(?:\.[\p{L}_][\p{L}\p{M}\p{N}_'?!]*)*$/u.test(value);

/** `_root_.` qualifies a Lean reference; it is not part of the constant's name. */
export const leanNameWithoutRoot = (name: string): string => name.replace(/^_root_\./u, '');

/** Recognize a single pasted declaration reference, without interpreting Lean expressions. */
export function leanLookupReference(query: string) {
  const reference = query
    .trim()
    .replace(/^#check\s+/u, '')
    .replace(/^@/u, '');
  if (!isSimpleLeanName(reference)) return undefined;
  const rooted = reference.startsWith('_root_.');
  return { name: leanNameWithoutRoot(reference), rooted };
}

/** Ordinary qualified names explicitly written in prose; preserve first mention and normalize root prefixes. */
export function qualifiedLeanReferences(text: string): string[] {
  return [
    ...new Set(
      [
        ...text.matchAll(
          /(?<![\p{L}\p{M}\p{N}_'?!\.])[\p{L}_][\p{L}\p{M}\p{N}_'?!]*(?:\.[\p{L}_][\p{L}\p{M}\p{N}_'?!]*)+/gu,
        ),
      ].map(match => match[0].replace(/^_root_\./u, '')),
    ),
  ];
}

/** Mask comments and string literals while preserving line boundaries and source offsets. */
export function maskLeanCommentsAndStrings(
  source: string,
  onDocComment?: (start: number, end: number) => void,
): string {
  return maskLeanText(source, true, onDocComment);
}

/** Ordinary source scopes are lookup hints; Lean remains the authority on elaborated names.
 * A `mutual` block is closed by a bare `end` too, so it is tracked as a scope that opens no namespace. */
export const leanScopeCommands = (cleaned: string) =>
  cleaned.matchAll(
    /^[ \t]*(?:(?:noncomputable|public|private|meta)[ \t]+)*(namespace|section|mutual|end|variable|open)(?:[ \t]+([^\n]*))?[ \t]*\r?$/gmu,
  );

export type LeanScope = { kind: 'namespace' | 'section' | 'mutual'; name: string };
export function updateLeanScopes(scopes: LeanScope[], kind: string, name = ''): void {
  if (kind === 'namespace' || kind === 'section') scopes.push({ kind, name });
  else if (kind === 'mutual') scopes.push({ kind, name: '' });
  else if (kind === 'end') scopes.pop();
}
export const leanScopeNamespace = (scopes: readonly LeanScope[]) =>
  scopes
    .filter(scope => scope.kind === 'namespace')
    .map(scope => scope.name)
    .join('.');

/** Preserve string-valued definitions when preparing a statement-only snapshot. */
export function maskLeanComments(source: string): string {
  return maskLeanText(source, false);
}

/** Equivalent comparison spelling when the two operands exchange places. */
export const reversedLeanComparisons = new Map([
  ['>', '<'],
  ['≥', '≤'],
  ['>=', '≤'],
  ['⊇', '⊆'],
  ['⊃', '⊂'],
]);

/** Tokens used for ranking printed Lean types. */
export const leanSurfaceTokens = (value: string): string[] =>
  // Unicode classifies ᶜ as a letter, but Mathlib uses it as a postfix operator.
  value.replaceAll('ᶜ', ' ᶜ ').match(/[\p{L}_][\p{L}\p{M}\p{N}_'.]*|\d+|⁻¹'|''|<->|->|<=|>=|\S/gu) ?? [];

export function leanTopLevelTokenIndexes(tokens: readonly string[]): number[] {
  const indexes: number[] = [];
  let depth = 0;
  for (const [index, token] of tokens.entries()) {
    if ('([{⟨⦃'.includes(token)) {
      if (depth === 0) indexes.push(index);
      depth++;
    } else if (')]}⟩⦄'.includes(token)) {
      depth--;
      if (depth === 0) indexes.push(index);
    } else if (depth === 0) indexes.push(index);
  }
  return indexes;
}

/** Return the final proposition and how many leading tokens it consumes. */
export function leanConclusionTokens(
  tokens: string[],
  onPrefix?: (kind: 'forall' | 'arrow', tokens: string[]) => void,
) {
  let start = 0;
  while (tokens.length) {
    const indexes = leanTopLevelTokenIndexes(tokens);
    if (tokens[0] === '(' && tokens.at(-1) === ')' && indexes.length === 2) {
      tokens = tokens.slice(1, -1);
      start++;
      continue;
    }
    if (tokens[0] === '∀' || tokens[0] === 'forall') {
      const comma = indexes.find(index => tokens[index] === ',');
      if (comma === undefined) break;
      if (onPrefix) onPrefix('forall', tokens.slice(1, comma));
      tokens = tokens.slice(comma + 1);
      start += comma + 1;
      continue;
    }
    if (
      tokens[0] === '∃' ||
      tokens[0] === 'exists' ||
      indexes.some(index => tokens[index] === '↔' || tokens[index] === '<->')
    )
      break;
    const arrow = indexes.find(index => tokens[index] === '→' || tokens[index] === '->');
    if (arrow === undefined) break;
    if (onPrefix) onPrefix('arrow', tokens.slice(0, arrow));
    tokens = tokens.slice(arrow + 1);
    start += arrow + 1;
  }
  return { tokens, start };
}

function maskLeanText(
  source: string,
  maskStrings: boolean,
  onDocComment?: (start: number, end: number) => void,
): string {
  const chunks: string[] = [];
  let visibleStart = 0;
  let hiddenStart = -1;
  let blockDepth = 0;
  let lineComment = false;
  let quote = false;
  let escaped = false;
  const beginHidden = (index: number) => {
    chunks.push(source.slice(visibleStart, index));
    hiddenStart = index;
  };
  const endHidden = (index: number) => {
    chunks.push(source.slice(hiddenStart, index).replace(/[^\r\n]+/g, text => ' '.repeat(text.length)));
    visibleStart = index;
    hiddenStart = -1;
  };
  for (let index = 0; index < source.length; index++) {
    const current = source[index];
    const next = source[index + 1];
    if (lineComment) {
      if (current === '\n') {
        lineComment = false;
        endHidden(index + 1);
      }
    } else if (blockDepth) {
      if (current === '/' && next === '-') {
        blockDepth++;
        index++;
      } else if (current === '-' && next === '/') {
        if (--blockDepth === 0) {
          if (onDocComment && source.startsWith('/--', hiddenStart)) onDocComment(hiddenStart, index + 2);
          endHidden(index + 2);
        }
        index++;
      }
    } else if (quote) {
      if (escaped) escaped = false;
      else if (current === '\\') escaped = true;
      else if (current === '"') {
        quote = false;
        if (maskStrings) endHidden(index + 1);
      }
    } else if (current === '-' && next === '-') {
      beginHidden(index);
      lineComment = true;
      index++;
    } else if (current === '/' && next === '-') {
      beginHidden(index);
      blockDepth = 1;
      index++;
    } else if (current === '"') {
      if (maskStrings) beginHidden(index);
      quote = true;
    }
  }
  if (hiddenStart >= 0) endHidden(source.length);
  chunks.push(source.slice(visibleStart));
  return chunks.join('');
}
