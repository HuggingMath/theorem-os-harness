import fs from 'node:fs';
import path from 'node:path';
import { parse as parseToml } from 'smol-toml';
import { isAllowedMathProofSource } from './mathProofSourcePolicy';
import { mathDigest } from './mathRuntimeIo';
import { mathConstructionImports, localModuleFile } from './leanSyntax';
export {
  mathConstructionImports,
  mathConstructionHeader,
  mathConstructionImportSpans,
  localModuleFile,
} from './leanSyntax';

/** Lake project configuration, in the order recorded by every environment digest. */
export const LAKE_CONFIGURATION_FILES: readonly string[] = [
  'lean-toolchain',
  'lakefile.toml',
  'lakefile.lean',
  'lake-manifest.json',
  '.lake/package-overrides.json',
];

const assertRegularSource = (root: string, relative: string): string => {
  if (!isAllowedMathProofSource(relative)) throw new Error(`math_construction_source_excluded: ${relative}`);
  const file = path.join(root, relative);
  if (fs.realpathSync(file) !== file || !fs.lstatSync(file).isFile())
    throw new Error('math_construction_source_path_invalid');
  return file;
};

function localSourceDirectories(root: string): Set<string> {
  const directories = new Set(['', 'src']);
  const config = path.join(root, 'lakefile.toml');
  if (fs.existsSync(config)) {
    if (fs.realpathSync(config) !== config || !fs.lstatSync(config).isFile())
      throw new Error('math_construction_config_path_invalid');
    const parsed = parseToml(fs.readFileSync(config, 'utf8'));
    for (const library of Array.isArray(parsed.lean_lib) ? parsed.lean_lib : []) {
      if (library && typeof library === 'object' && 'srcDir' in library && typeof library.srcDir === 'string') {
        const directory = library.srcDir;
        if (directory === '.') directories.add('');
        else if (
          !path.isAbsolute(directory) &&
          directory.split(/[\\/]/u).every(part => part && part !== '..' && part !== '.')
        )
          directories.add(directory);
        else throw new Error('math_construction_source_directory_invalid');
      }
    }
  }
  return directories;
}

const localImportFiles = (root: string, directories: Iterable<string>, moduleFile: string) => {
  return [...directories]
    .map(directory => ({ file: directory ? `${directory}/${moduleFile}` : moduleFile, sourceRoot: directory }))
    .filter(candidate => fs.existsSync(path.join(root, candidate.file)));
};

/** Validate paths before reading them, including the transitive project-local import closure. */
export function assertMathConstructionSources(rootInput: string, files: readonly string[]): void {
  for (const file of files)
    if (!isAllowedMathProofSource(file)) throw new Error(`math_construction_source_excluded: ${file}`);
  const root = fs.realpathSync(rootInput);
  const directories = localSourceDirectories(root);
  const queue = [...files];
  const visited = new Set<string>();
  for (let index = 0; index < queue.length; index++) {
    const relative = queue[index]!;
    if (visited.has(relative)) continue;
    visited.add(relative);
    const file = assertRegularSource(root, relative);
    const source = fs.readFileSync(file, 'utf8');
    for (const name of mathConstructionImports(source)) {
      const moduleFile = localModuleFile(name);
      if (!isAllowedMathProofSource(moduleFile)) throw new Error(`math_construction_import_excluded: ${name}`);
      queue.push(...localImportFiles(root, directories, moduleFile).map(candidate => candidate.file));
    }
  }
}

/** A project-local module with the local files it imports and the digest of the bytes they were read from. */
export type MathLocalModule = {
  file: string;
  sourceRoot: string;
  module: string;
  imports: string[];
  sourceDigest: string;
};

/** Dependency-first project-local import closure; package imports stay with the frozen package artifacts. */
export function mathLocalModuleGraph(rootInput: string, input: string | readonly string[]): MathLocalModule[] {
  const root = fs.realpathSync(rootInput);
  const directories = [...localSourceDirectories(root)];
  const ordered: MathLocalModule[] = [];
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const visit = (file: string, sourceRoot: string): void => {
    if (visited.has(file)) return;
    if (visiting.has(file)) throw new Error('math_local_module_import_cycle');
    const absolute = path.resolve(root, file);
    if (
      path.relative(root, absolute).startsWith('..') ||
      !file.endsWith('.lean') ||
      fs.realpathSync(absolute) !== absolute ||
      !fs.lstatSync(absolute).isFile()
    )
      throw new Error('math_local_module_source_invalid');
    visiting.add(file);
    const bytes = fs.readFileSync(absolute),
      imports: string[] = [];
    for (const name of mathConstructionImports(bytes.toString('utf8'))) {
      const candidate = localImportFiles(root, directories, localModuleFile(name))[0];
      if (!candidate) continue;
      visit(candidate.file, candidate.sourceRoot);
      if (!imports.includes(candidate.file)) imports.push(candidate.file);
    }
    visiting.delete(file);
    visited.add(file);
    ordered.push({
      file,
      sourceRoot: sourceRoot || '.',
      imports,
      sourceDigest: mathDigest(bytes),
      module: path.posix
        .relative(sourceRoot || '.', file)
        .replace(/\.lean$/u, '')
        .replaceAll('/', '.'),
    });
  };
  for (const relative of typeof input === 'string' ? [input] : input) {
    const sourceRoot =
      directories
        .filter(directory => directory && relative.startsWith(`${directory}/`))
        .sort((a, b) => b.length - a.length)[0] || '';
    visit(relative, sourceRoot);
  }
  return ordered;
}

/** Compile only the project-local import closure, reusing frozen package artifacts. */
export function mathLocalModuleBuildOrder(
  rootInput: string,
  input: string | readonly string[],
): { file: string; sourceRoot: string; module: string }[] {
  return mathLocalModuleGraph(rootInput, input).map(({ file, sourceRoot, module }) => ({ file, sourceRoot, module }));
}

/** Called only on the disposable verifier checkout, before it is mounted for Lean. */
export function pruneMathConstructionCheckout(checkoutRoot: string, projectRoot: string): void {
  const directories = [checkoutRoot];
  for (let index = 0; index < directories.length; index++) {
    const directory = directories[index]!;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === '.lake' || entry.isSymbolicLink()) continue;
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) directories.push(file);
      else if (entry.isFile() && entry.name.endsWith('.lean') && entry.name !== 'lakefile.lean') {
        const projectRelative = path.relative(projectRoot, file);
        const relative =
          projectRelative === '..' || projectRelative.startsWith(`..${path.sep}`)
            ? path.relative(checkoutRoot, file)
            : projectRelative;
        if (!isAllowedMathProofSource(relative.replaceAll(path.sep, '/'))) fs.unlinkSync(file);
      }
    }
  }
}
