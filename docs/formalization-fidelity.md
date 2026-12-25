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

Run the complete formalization regression suite with both pinned environments:

```bash
bun run test:formalization \
  --current-env-file /absolute/path/to/current-math.env \
  --legacy-env-file /absolute/path/to/lean48-math.env \
  --report /absolute/path/to/formalization-tests.json
```

The command enables native reference checks and passes the Lean 4.8 installation,
packages and environment file to every relevant test. The environment files must
point to the pinned toolchains and matching precompiled Mathlib packages; their
`PATH` must include the working sandbox and FUSE tools. The legacy `ELAN_HOME`
may identify its native toolchain or an Elan home containing the pinned 4.8.0
toolchain. The command resolves the native binaries, rejects unresolved Elan
shims and checks the compiler and Lake versions before starting the tests.
The legacy trusted cache root identifies the package directory, or supply
`--legacy-packages` explicitly. The current Lean 4.36 tests
also require the installed toolchain under the usual `~/.elan/toolchains` path.
The command runs offline without model calls and fails on any failed, skipped
or todo test. Missing dependencies must be fixed before this check can pass.
