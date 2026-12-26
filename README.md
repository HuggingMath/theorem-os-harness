<div align="center">
  <h1>TheoremOS Harness</h1>
  <p><strong>Write, check and resume Lean 4 proofs with a single agent or a research team.</strong></p>
  <p>
    Built by <a href="https://westlakenlp.com/"><strong>WestlakeNLP</strong></a> (Natural Language Processing Lab, <a href="https://en.westlake.edu.cn/">Westlake University</a>)
  </p>
  <p>
    English · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a>
  </p>
  <p>
    <a href="#overview-film">1-Min Demo</a> ·
    <a href="https://theoremos.huggingmath.com/en/archive.html">Browse Proof Archive</a> ·
    <a href="https://app.huggingmath.com/">Cloud Workbench</a> ·
    <a href="#quick-start">Quick start</a> ·
    <a href="#runtime">Proof loop</a> ·
    <a href="#lean-task">Your own task</a> ·
    <a href="#modules">Extend the harness</a> ·
    <a href="#verified-proof-highlights">Proof records</a> ·
    <a href="./docs/README.md">Docs</a> ·
    <a href="./CITATION.cff">Cite</a>
  </p>
  <p>
    <a href="https://github.com/HuggingMath/theorem-os-harness/actions/workflows/verify.yml"><img alt="Verify TheoremOS CI" src="https://img.shields.io/github/actions/workflow/status/HuggingMath/theorem-os-harness/verify.yml?branch=main&amp;style=flat&amp;labelColor=292524&amp;label=CI"></a>
    <a href="./examples/README.md"><img alt="Lean 4.37.1" src="https://img.shields.io/badge/Lean-4.37.1-2f6f56?style=flat&amp;labelColor=292524"></a>
    <a href="./LICENSE"><img alt="License AGPL-3.0-only" src="https://img.shields.io/badge/license-AGPL--3.0--only-c95633?style=flat&amp;labelColor=292524"></a>
  </p>
  <br>
  <a href="https://app.huggingmath.com/">
    <img src="./docs/assets/workbench-desktop-en.png" alt="TheoremOS workbench with natural language, TeX, and Lean problem input, research mode selection, and budget controls" width="100%">
  </a>
</div>

TheoremOS Harness runs proof searches from a Lean file, natural language or TeX. Each run keeps the original statement, a separate Git worktree, candidate proofs and Lean diagnostics. The host checks the selected proof against every original goal before reporting a pass. [How acceptance works](./src/solver/evaluation.ts)

This repository contains the TypeScript CLI, solver, verifier and web backend. The browser client, website and public archive are maintained in [HuggingMath/TheoremOS](https://github.com/HuggingMath/TheoremOS). The file `frontend-revision` pins the client used for builds.

<a id="overview-film"></a>

[Watch the one-minute demo](https://github.com/user-attachments/assets/57562769-aa15-474c-87ff-73265f097ec8) · [Run the workbench locally](./docs/web-workbench.md)

<a id="快速开始"></a>

## Quick start

Replay two attempts at proving Cantor’s theorem with the Lean standard library. The goals rule out a surjection onto the power set and an injection in the reverse direction. Each replay needs a fresh directory and runs without a model key. On Linux, install Git, Node.js 22+, Bun, Python 3, util-linux, Elan and Bubblewrap with user namespaces enabled.

```bash
git clone https://github.com/HuggingMath/theorem-os-harness.git
cd theorem-os-harness
bun install --frozen-lockfile
elan toolchain install leanprover/lean4:v4.37.1
bun run math doctor --lean-only

# Choose a new directory outside the checkout.
export THEOREMOS_REPLAY="$PWD/../theorem-os-runs/first-replay"
DEEPSCIENTIST_MATH_SANDBOX_BACKEND=bwrap bun run math example replay --dir "$THEOREMOS_REPLAY"
bun run math inspect --run "$THEOREMOS_REPLAY/result.json"
```

The first proof applies injectivity to two predicates in the wrong order. Lean rejects it. The second proof swaps them. The two `proof_checked` events should show `passed: false` and then `passed: true`. After the host checks both original goals, `inspect` reports `evaluated_passed`. [Compare the candidates](./scripts/mathematics/proofReplay.ts) · [Read the replay files](./examples/getting-started/README.md)

<a id="runtime"></a>

## Inside the harness

![Lean diagnostics feed the next proof attempt. The host checks the selected commit against the original declarations and pinned environment.](./docs/assets/harness-architecture.svg)

A solo agent (`--workers 1`) works through the goals in one session. In a team, the Codex Lead assigns files to members who share one worktree. Each file has one writer at a time. The default team capacity is four, including the Lead. [Team workflow](./docs/codex-skill-runtime.md)

The host saves candidate commits, diagnostics and usage in S1 checkpoints. S3 independently checks every original target against the selected commit. In the replay directory, compare `workspace/generated/problem/Submission.lean` with the `solution_commit` and `evaluator` fields in `result.json`. The `summary.json` file records `modelInvoked: false` and `official: false`. [Acceptance checks](./docs/solver-modules.md#从候选证明到整题通过)

<a id="lean-task"></a>

## Work on your own problem

For text or TeX, the workbench can start proving a compiled statement while a reviewer checks it against the original. Choose guided participation to confirm the statement and approve the first plan before proving. [Formalization](./docs/formalization.md) · [Statement review](./docs/formalization-fidelity.md)

For Lean, put a standard-library `Problem.lean` with named targets and a `task.md` with proof instructions in a directory outside the checkout. Run these commands from the repository root with a fresh `workspace` path.

```bash
export THEOREMOS_CASE="/absolute/path/to/my-problem"
bun run build --state-root "$THEOREMOS_CASE/build-state"
bun run math bootstrap-lean-task \
  --source "$THEOREMOS_CASE/Problem.lean" \
  --task-file "$THEOREMOS_CASE/task.md" \
  --environment standard \
  --workspace "$THEOREMOS_CASE/workspace"
```

Install the Codex CLI 0.180.0. Use the build’s `buildManifestRef` for `THEOREMOS_MANIFEST` and supply an authenticated profile and a supported model. This solo run allows up to three turns and skips automatic explanations. [Codex configuration](./docs/codex-skill-runtime.md#codex-configuration)

```bash
export THEOREMOS_MANIFEST="/absolute/path/to/manifest.json"
DEEPSCIENTIST_MATH_SANDBOX_BACKEND=bwrap bun run math run \
  --build-manifest "$THEOREMOS_MANIFEST" \
  --workspace "$THEOREMOS_CASE/workspace" \
  --task-file "$THEOREMOS_CASE/task.md" \
  --output "$THEOREMOS_CASE/result.json" \
  --harness-profile /path/to/authenticated-codex-profile \
  --model your-model-id \
  --workers 1 --max-turns 3 --no-explanations
```

- For a preflight, append `--startup-only --check-statement`. Once the status is `prepared`, replace those flags with `--resume` to start solving.
- For a team run with plan approval, replace `--workers 1` with `--agent-team 4 --plan-approval` on a new task. [Review the plan](./docs/usage.md#5-查看研究状态与审批路线)
- After an interruption, run `bun run math inspect --run "$THEOREMOS_CASE/result.json"`. Keep `result.json.runtime/` and repeat the original solve command with `--resume`. [Budgets and recovery](./docs/usage.md#4-恢复运行)

<a id="modules"></a>

## Extend the harness

`runSolver(args, root, modules)` accepts versioned policies. The replay replaces `M1.open` to supply preset proofs. M2 checks the evidence, M3 chooses the next step and M4 builds the context. M5 records the organization version. Update the changed module’s version and use a fresh run so the host can check `methodDigest` on resume. [Try changing M4](./examples/components/README.md#调整-m4-的可选上下文) · [Module interfaces](./docs/solver-modules.md)

<a id="verified-proof-highlights"></a>
<a id="lean-eval-and-public-records"></a>

## Inspect proof records

- **Official LeanEval responses** include the originating system and a link to each submission. [Accepted submissions](./accepted/README.md)
- **Local Lean checks** record results on fixed statements (`official: false`). Inspect the proof sources, goals and receipts for [IMO 2026](./examples/imo2026/RESULTS.en.md) and [OpenAI Math](./research/openai-math/).
- **Reproduce a proof locally** with the [Dimitrov proof kit](./examples/dimitrov/README.md) or browse the [examples](./examples/README.md).

## Contribute and cite

[Contributing](./CONTRIBUTING.md) · [Good first issues](https://github.com/HuggingMath/theorem-os-harness/labels/good%20first%20issue) · [Discussions](https://github.com/HuggingMath/theorem-os-harness/discussions)

Project-authored code is licensed under [AGPL-3.0-only](./LICENSE). Cite the release or commit you used. [Third-party software and problem sources](./NOTICE) · [Citation](./CITATION.cff)
