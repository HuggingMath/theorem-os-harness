# Contributing to TheoremOS

English · [简体中文](CONTRIBUTING.zh-CN.md)

For a first run, start with the [README](README.md). To change the project, find the relevant code below and run the checks for that part. The [documentation index](docs/README.md) links to subsystem guides; [AGENTS.md](AGENTS.md) describes the runtime boundaries.

## Set up a checkout

Run commands from the repository root. The project pins Bun 1.4.0; CI also uses Node.js 22.

```bash
bun install --frozen-lockfile
```

For a smaller development checkout, run `git sparse-checkout set --no-cone '/*' '!/results/' '!/theoremos-review/'`. Use `git sparse-checkout disable` to restore the complete tree. The [archive index](docs/history/README.md) links to the experiment records and review snapshots omitted from `git archive`.

Native proof checks need Lean. On Linux x86_64 or aarch64, [install-elan.sh](scripts/install-elan.sh) installs the pinned elan manager without selecting a toolchain. Use the Lean release pinned by the project or fixture you are checking. Local development checks do not need model credentials; do not call a live model or change global Codex configuration to validate a change.

## Find the code

| Area | Start here |
| --- | --- |
| CLI and proof runs | [CLI entry](bin/math.ts), [solver](src/solver/). Start with [run.ts](src/solver/run.ts) for the run lifecycle and [evaluation.ts](src/solver/evaluation.ts) for final acceptance. |
| Mathematics and model sessions | [Mathematics services](src/math/) own formalization, retrieval and verification; [runtime](src/runtime/) owns model connections. |
| Web workbench | [apps/web/](apps/web/) contains the optional service. The client is in the [product repository](https://github.com/HuggingMath/TheoremOS/tree/main/frontend/apps/web/client). The CLI and mathematics services must work without it. |
| Public website | Source and build instructions are in the [product repository](https://github.com/HuggingMath/TheoremOS/tree/main/frontend). |
| Tests | Backend tests live in `tests/`. The browser tests are in the [product repository](https://github.com/HuggingMath/TheoremOS/tree/main/frontend/scripts/e2e). |
| Research and proof tools | [skills/](skills/) contains pinned research instructions, [resources/](resources/) contains proof environments and library inputs, and [research/](research/) holds the team protocol and published OpenAI Math records. See [examples/](examples/) for worked runs and adapters. |

## Check a change

[CI](.github/workflows/verify.yml) runs `verify`, `verify-research-workflows` and `verify-solver` for Lean 4.34.1, 4.36.0 and 4.37.1. If you rename a required job or change the matrix, update the [main branch rules](https://github.com/HuggingMath/theorem-os-harness/rules?ref=refs%2Fheads%2Fmain).

During development, run the closest test file, for example `bun x vitest run tests/webOperations.test.ts`. Before submitting code, run:

```bash
bun run check
```

`bun run check` runs the document, formatting and TypeScript checks in the Harness checkout. It then loads the frontend pinned by `frontend-revision` to type-check the workbench and website and run Vitest. The full suite includes browser and native Lean tests. To focus the Vitest step, pass test paths, for example `bun run check -- tests/webOperations.test.ts`.

For documentation edits, run `bun run check:docs` or append a Markdown path to check one page. It follows local Markdown and HTML links, images and Markdown section anchors. Check external URLs separately. Run `bun run format` to apply [Prettier](.prettierrc.json) to the paths in [package.json](package.json).

| When the change affects… | Additional check |
| --- | --- |
| CLI or solver runtime boundaries | Run the affected tests and `bun run build` (headless CLI bundle). |
| Solver reliability with native Lean | `bun run test:solver-reliability`. See the **verify-solver** job in [CI](.github/workflows/verify.yml) for the Lean versions and Linux sandbox prerequisites. |
| Workbench behavior | `bun run build:web`, then the relevant Playwright scenario, for example `bun run test:web-login`. Install the test browser with `bunx playwright install chromium` if needed. |
| Public website | Run `bun run build:site` and the [catalog checks](docs/website.md). |

CI runs the extended browser suites on manual dispatch or when a calling workflow requests the full set. Add browser scenarios in the [product repository](https://github.com/HuggingMath/TheoremOS/tree/main/frontend/scripts/e2e) and update the `frontend-revision` file to use them here.

## Preserve evidence and generated assets

- Keep published archive paths and bytes stable: `accepted/`, `submitted/`, `in-progress/`, `results/` and `theoremos-review/`. Keep existing proofs, notes, run records, and the paths and versions quoted in historical documents intact.
- Preserve test fixtures, screenshots, and the recorded evidence under `examples/knowledge-reuse/`. Check [format exclusions](.prettierignore) before formatting generated files or fixtures.

For maintenance, reproduce issues in isolation and fix the shared mechanism. Leave active proofs, researcher assignments, run progress and submissions to the solver unless explicitly authorized. Keep credentials out of commits.

## Security reports and upgrades

Use the [private reporting instructions](SECURITY.md) for suspected vulnerabilities.

Check [GitHub Releases](https://github.com/HuggingMath/theorem-os-harness/releases) for tagged versions. For deployment and rollback, see the [operations guide](docs/web-operations.md).
