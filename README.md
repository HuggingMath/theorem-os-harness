<div align="center">
  <p>English · <a href="./README.zh-CN.md" lang="zh-CN">简体中文</a></p>
  <h1>TheoremOS Harness</h1>
  <p><strong>Open-source Lean 4 proof harness — run solo agents or research teams with zero-trust kernel verification.</strong></p>
  <p>
    <a href="#overview-film">1-Min Demo</a> ·
    <a href="https://app.huggingmath.com/">Cloud Workbench</a> ·
    <a href="https://theoremos.huggingmath.com/en/archive.html">Proof Archive</a> ·
    <a href="#quick-start">Quick Start</a> ·
    <a href="./docs/README.md">Docs</a>
  </p>
  <p>Discuss Lean 4 and AI-assisted proofs in Chinese. Search QQ for group <strong>1138210859</strong>.</p>
  <p>
    <a href="https://github.com/HuggingMath/theorem-os-harness"><img alt="GitHub stars" src="https://img.shields.io/github/stars/HuggingMath/theorem-os-harness?style=flat&amp;labelColor=292524&amp;color=1e3a5f"></a>
    <a href="https://github.com/HuggingMath/theorem-os-harness/actions/workflows/verify.yml"><img alt="Verify TheoremOS CI" src="https://img.shields.io/github/actions/workflow/status/HuggingMath/theorem-os-harness/verify.yml?branch=main&amp;style=flat&amp;labelColor=292524&amp;label=CI"></a>
    <a href="./examples/README.md"><img alt="Lean 4.37.1" src="https://img.shields.io/badge/Lean-4.37.1-2f6f56?style=flat&amp;labelColor=292524"></a>
    <a href="./LICENSE"><img alt="License AGPL-3.0-only" src="https://img.shields.io/badge/license-AGPL--3.0--only-c95633?style=flat&amp;labelColor=292524"></a>
    <a href="https://westlakenlp.com/"><img alt="WestlakeNLP Lab" src="https://img.shields.io/badge/Lab-WestlakeNLP-1e3a5f?style=flat&amp;labelColor=292524"></a>
  </p>
</div>

<br>

**Run, inspect, and resume formal proof searches from Lean, TeX, or natural language.** Every run pins the original declarations and research Skill in an isolated Git worktree, checkpoints candidate commits and Lean diagnostics, and reports a pass only after an independent host recheck verifies every original goal.

> [!NOTE]
> This repository (`AGPL-3.0-only`) contains the **CLI, Codex agent-team solver runtime, independent verifier, and web backend**.
> The browser client, product website, and 29-record public archive live in [`HuggingMath/TheoremOS`](https://github.com/HuggingMath/TheoremOS) (pinned via `frontend-revision`).

---

<a id="verified-proof-highlights"></a>
<a id="lean-eval-and-public-records"></a>

## Verified Proof Highlights

- **IMO 2026 (`6/6`, 15/15 goals)** — Local zero-`sorry` Lean kernel passes on the shared pinned formalization (`official: false`) → [Per-problem comparison &amp; receipts](./examples/imo2026/RESULTS.en.md)
- **Official Lean-Eval passes** — Accepted proofs with submission links and provenance → [Accepted submissions](./accepted/README.md) · [Dimitrov Proof Kit](./examples/dimitrov/README.md)
- **OpenAI Math archives** — Local Lean checks, proof targets, and research trajectories (`official: false`) → [OpenAI Math records](./research/openai-math/) · [All examples](./examples/README.md)

<a id="overview-film"></a>

> 🎬 **[Watch the 1-minute demo](https://github.com/user-attachments/assets/57562769-aa15-474c-87ff-73265f097ec8)** · **[Run the web workbench locally](./docs/web-workbench.md)**

---

<a id="quick-start"></a>
<a id="快速开始"></a>

## Quick Start (Zero API Key Replay)

Replay a two-attempt Lean 4.37.1 proof of Cantor's theorem (attempt 1 fails with a type mismatch → attempt 2 swaps the predicates → host recheck accepts both original goals) with **no model key**.

*Requires Linux with Git, Node.js 22+, Bun, Python 3, `util-linux`, Elan, and Bubblewrap (`user_namespaces`). On macOS or Windows, run inside WSL2 or a Linux VM, or try the [Cloud Workbench](https://app.huggingmath.com/).*

```bash
git clone --depth 1 https://github.com/HuggingMath/theorem-os-harness.git && cd theorem-os-harness
bun install --frozen-lockfile
elan toolchain install leanprover/lean4:v4.37.1
bun run math doctor --lean-only

# Choose a fresh directory outside the checkout
export THEOREMOS_REPLAY="$PWD/../theorem-os-runs/first-replay"
DEEPSCIENTIST_MATH_SANDBOX_BACKEND=bwrap bun run math example replay --dir "$THEOREMOS_REPLAY"
bun run math inspect --run "$THEOREMOS_REPLAY/result.json"
# proof_checked: passed=false -> passed=true  |  host recheck: evaluated_passed
```

[Compare the candidates](./scripts/mathematics/proofReplay.ts) · [Read the replay files](./examples/getting-started/README.md)

---

<a id="runtime"></a>
<a id="modules"></a>

## How It Works

```mermaid
flowchart LR
  A["Frozen Task & Lean Env"] --> B["Solo Agent or Codex Team"]
  B -->|"candidate edits in Git worktree"| C["Local Lean Diagnostics"]
  C -->|"errors & open goals"| B
  B -->|"writer shutdown & freeze"| D["Independent Host Recheck"]
  D --> E["Verified Proof & Artifacts"]
```

- **Frozen task & research Skill** — Pins original Lean declarations, editable files, toolchain (`Lean 4.37.1`), and `.agents/skills/theoremos-research` inside an isolated Git worktree.
- **Solo researcher or Codex agent team** — Run one Codex session (`--workers 1`) or an agent-organized team (`--agent-team 2–8`, one writer per file) with optional route approval (`--plan-approval`), specialty roles, and personal Agent/Skill expert cards ([team workflow](./docs/codex-skill-runtime.md)).
- **Formalization & draft counterexample checks** — Convert natural language or TeX into Lean 4, run independent statement fidelity review, and inspect counterexamples on Lean drafts ([formalization](./docs/formalization.md) · [statement review](./docs/formalization-fidelity.md)).
- **Checkpointed recovery & independent acceptance** — Save candidate commits, diagnostics, and usage for `--resume` recovery; after writer shutdown, the host independently rechecks every original goal before reporting `evaluated_passed` ([acceptance implementation](./src/solver/evaluation.ts) · [library catalog](./docs/library-catalog.md) · [theorem knowledge](./docs/theorem-knowledge.md)).

For programmatic solver hooks and host verification contracts, see [`docs/solver-modules.md`](./docs/solver-modules.md).

---

<a id="lean-task"></a>

## Run on Your Own Problem

- **Natural language or TeX**: Launch via the [Web Workbench](./docs/web-workbench.md); pick guided participation to confirm the formalized statement and approve the first plan before proving ([formalization](./docs/formalization.md) · [statement review](./docs/formalization-fidelity.md)).
- **Lean task**: Place a standard-library `Problem.lean` (with named targets) and `task.md` in a directory outside the checkout, then bootstrap and run with Codex CLI `0.180.0` ([Codex config](./docs/codex-skill-runtime.md#codex-configuration)):

```bash
export THEOREMOS_CASE="/absolute/path/to/my-problem"
bun run build --state-root "$THEOREMOS_CASE/build-state"
bun run math bootstrap-lean-task \
  --source "$THEOREMOS_CASE/Problem.lean" \
  --task-file "$THEOREMOS_CASE/task.md" \
  --environment standard \
  --workspace "$THEOREMOS_CASE/workspace"

# Set THEOREMOS_MANIFEST to the buildManifestRef printed by `bun run build`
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

- **Preflight first**: Append `--startup-only --check-statement`, then switch to `--resume` once `prepared`.
- **Team mode with plan approval**: Replace `--workers 1` with `--agent-team 4 --plan-approval` ([review the plan](./docs/usage.md#5-查看研究状态与审批路线)).
- **Resume after interruption**: Run `bun run math inspect --run "$THEOREMOS_CASE/result.json"`, keep `result.json.runtime/`, and re-run with `--resume` ([recovery guide](./docs/usage.md#4-恢复运行)).

<details>
<summary><b>Preview the Web Workbench interface</b></summary>
<br>
<a href="https://app.huggingmath.com/">
  <img src="./docs/assets/workbench-desktop-en.png" alt="TheoremOS workbench with natural language, TeX, and Lean problem input, research mode selection, and budget controls" width="100%">
</a>
</details>

---

## Community, License &amp; Citation

Built by **[WestlakeNLP](https://westlakenlp.com/)** (Natural Language Processing Lab, [Westlake University](https://en.westlake.edu.cn/)).

[Contributing](./CONTRIBUTING.md) · [Good First Issues](https://github.com/HuggingMath/theorem-os-harness/labels/good%20first%20issue) · [Discussions](https://github.com/HuggingMath/theorem-os-harness/discussions) · [Product Site &amp; Archives](https://github.com/HuggingMath/TheoremOS)

Project-authored code is licensed under **[AGPL-3.0-only](./LICENSE)** ([third-party notices](./NOTICE) · [CITATION.cff](./CITATION.cff)).

<details>
<summary><b>Cite TheoremOS (BibTeX)</b></summary>

```bibtex
@software{liu2026theoremos_harness,
  author  = {Liu, Zhenhao and {TheoremOS contributors}},
  title   = {TheoremOS Harness},
  year    = {2026},
  note    = {WestlakeNLP, Westlake University},
  url     = {https://github.com/HuggingMath/theorem-os-harness}
}
```

</details>
