# Whole-task fidelity

The independent generation workflow and v2 model evaluation use `task-preserving-v2` to compare each whole claim with its Lean statement. The default direct generation workflow records compiler evidence. Its Web background review has a separate record. [Choose a workflow](formalization.md)

Every reviewer records each target's complete source claim and candidate claim,
hypothesis scope, quantifier order, all observed binder IDs and actual conclusion
dependencies. The host checks target coverage, exact source quotations and the
binder/dependency lists against its Lean observation. The source interpretation
and mathematical explanations remain model judgments.

To decide which class strength a problem requires, try the source operations in the pinned environment. If instance synthesis fails, identify the missing operation, the additional structure it requires and the alternative reading that this rules out. Preserve the weaker assumptions whenever they suffice to state the task.

An approval includes a `sourceContract`. The reviewer restates the original in Lean after seeing the candidate and supplies a bijection between the two sets of targets. Include complete definitions and use `by sorry` as the entire body of each theorem. The host accepts surrounding whitespace and rejects comments or executable proofs in these bodies.

The host compiles predicate carriers and applies [guarded reference comparison](formalization-reference.md) to each pair of complete claims. It verifies the source, environment and generated query again when loading approved artifacts or completed reviews.

| Change | Policy |
| --- | --- |
| Definitional identity of complete claims, including binder renaming | Supported |
| Reordering independent universal binders | Supported with a bijection that preserves dependencies |
| Fixed representation conversions | Supported under the [documented side conditions](formalization-reference.md) in current Mathlib |
| Replacing a whole-structure assumption by a condition on a single pair | Requires a correspondence for the whole task |
| Changing quantifier order or dependencies | Requires a correspondence for the whole task |
| Unrecognized conversion or a proof in only one direction | `not-established` |

For example, in `(∃ i, ∀ a b, W a b i) → ∀ a b, C a b`, the premise supplies one witness for all pairs. In `∀ a b i, W a b i → C a b`, the witness can depend on the pair. Reordering independent binders cannot bridge that difference.

With `task-preserving-v2`, the host first checks all target pairs for definitional identity. Even for a trivial conclusion, the identity check requires definitional equality of the complete closed propositions, including their hypotheses. If any pair remains unresolved and time permits, the host checks the entire mapping again with structural and representation rules. The [receipt method](formalization-reference.md#receipt-versions) identifies the check that produced the result.

Independent generation requires every reviewer to approve and each required Lean check to establish correspondence. An unresolved check returns revision feedback. In fixed-candidate evaluation, it triggers a recheck. The verdict stays `unknown` if either required host check remains unresolved.

The comparison supports the pinned standard library, current Mathlib and Mathlib 4.8. The 4.8 environment uses structural correspondence. The newer representation rules require current Mathlib.

## Reviewer execution

Independent generation sets `workflow.reviewScheduling` to `parallel`. Reviewers use separate inputs, workspaces and threads. The runner waits for all roles to close and records their results in configuration order. Requests with no scheduling field run sequentially.

When the combined input and output schema fit in 64 KiB, the first message includes them. Larger inputs use frozen files. Blind backtranslation sees only the checked snapshot. Invalid output, such as an inexact quotation, returns to the same reviewer for repair within the original budget. Other valid reviews stay available. A valid `unknown` or `changes_requested` goes to the panel decision.

The model is responsible for the interpretation of the source. Independently reviewed artifacts record `authority: "model"` and `proofVerified: false`. The proof solver checks the frozen Lean targets separately.

## Regression tests

Run the direct generation, compilation, recovery and independent review tests with both pinned environments. The suite also exercises the bundled library, local module cache and sealed package snapshots.

```bash
bun run test:formalization \
  --current-env-file /absolute/path/to/current-math.env \
  --legacy-env-file /absolute/path/to/lean48-math.env \
  --report /absolute/path/to/formalization-tests.json
```

Use a Linux host with Bubblewrap, FUSE, Python 3 and the Codex CLI on `PATH`. The sandbox checks the installed CLI with `codex --version`. The suite runs offline and fails on any failed, skipped or todo test.

- The current environment needs the [pinned Lean toolchain](../resources/mathlib/environment.json) under `~/.elan/toolchains` and matching precompiled Mathlib packages. Run `bun run test:formalization --help` to see the pinned versions.
- For Lean 4.8.0, set `ELAN_HOME` in the legacy file to the native toolchain or the Elan home containing it. The runner checks the native Lean and Lake versions. Set a single trusted package cache root or pass `--legacy-packages DIRECTORY`.

The context tests also read superseded standard-library exports when those toolchains are installed. Cross-runtime comparisons are opt-in. Set `THEOREMOS_TEST_BINARY`, `THEOREMOS_TEST_REVIEW_CLI` or `THEOREMOS_TEST_CLI` to the corresponding migration binary to include its checks. The standalone HTML comparison also needs `bun run build:web`.
