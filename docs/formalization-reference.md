# Conservative Lean reference correspondence

Use [`compareFormalizationReference`](../src/solver/formalizationReference.ts) to check an explicit one-to-one mapping of candidate and reference targets. Supply a fresh directory and a pinned environment. The comparison runs Lean locally. A result of `established` records correspondence with the supplied Lean reference. The original problem still needs semantic review and a separate proof check. [Whole-task fidelity](formalization-fidelity.md)

## Compare complete claims

Write binders explicitly on each target. The host erases theorem proofs, preserves supported definitions and wraps the candidate and reference in separate namespaces. It represents each theorem as a predicate returning `Prop` and reconstructs the closed claim. Each universe stays universally quantified. The host renames universe parameters in order of first use and keeps independent universes distinct.

For `task-fidelity-v2`, the host tries the following checks in order.

1. In `identity/` it checks definitional equality of every pair of closed propositions. Lean checks both implications using the opposite proposition as the premise. The check accepts identical complete claims even if they are trivial.
2. If identity fails to establish the whole mapping and the operation still has time and has not been cancelled, `correspondence/` checks all pairs again. It can permute universal binders bijectively when their domains, dependencies and conclusions match, or apply one of the fixed representation conversions below. Both checks share a deadline and a verified dependency environment. Each has its own query and evidence.

The structural comparison guards against trivial conclusions, reflexive equalities, a conclusion already assumed and hypotheses reducing to `False`. For task fidelity, the exception requires definitional equality of the complete closed propositions, including all binders and assumptions. Lean still checks both directions. An extra binder or a changed premise can defeat identity even when each conclusion holds independently. The design draws on the comparison and baseline guards in [BEq+](https://github.com/augustepoiroux/LeanInteract/blob/768e18ebcb5c7ec34d308768a785389eeac37798/examples/beq_plus.py).

Check `comparison.json` for the result and each direction's evidence. The receipt binds the source hashes, generated program, configuration, environment, Lean tool identity and diagnostics. The validator compares the Lean JSON diagnostic with the saved result. A status of `not-established` leaves the correspondence unresolved. Receipts record `semanticEquivalenceClaimed: false` and `proofVerified: false`. Keep the comparison directory outside the proof project.

Set `THEOREMOS_TEST_REFERENCE_LEAN=1` to enable native Lean integration checks.

## Proved representation conversion

The first representation rule handles `IsConj x y` and the corresponding existential conjugation equation for arbitrary group elements. It admits multiplication reassociation and equation orientation only within the recognized conjugation expression. It does not invoke the theorem that the products `a*b` and `b*a` are conjugate, and cannot replace arbitrary provable goals by `True`. Outer parameters must still match bijectively with rigid universes and preserved dependencies. Two kernel-checked implications relate the original complete propositions.

Read the conversion trace in the captured Lean report to see which fixed rule applied. The cardinality rules require the exact templates below. The center-of-product rule applies only to the specified subgroup and equivalence.

## Receipt versions

Read the method alongside the receipt schema. Each schema version here applies to both `theoremos.formalization-reference` and `theoremos.reference-report`.

| Method | Schema | Use |
| --- | --- | --- |
| `definitional-identity-v1` | v7 | First check of every pair for `task-fidelity-v2` |
| `cardinality-correspondence-v7` | v6 | Full fallback for `task-fidelity-v2`, including complete definitional identity |
| `cardinality-correspondence-v5` | v4 | Standalone reference comparison and `task-fidelity-v1` |

Recovery validates each saved receipt against its original query and decision. For a v5 receipt, the validator uses the baseline guard recorded by `cardinality-correspondence-v6`. [Receipt validation](../src/math/formalizationReference.ts)

### Finite-family reindexing

For arbitrary types α and β, object condition P, set-valued map U, and set property Q, the host proves the equivalence between:

- `∀ s : Finset α, (∀ a ∈ s, P a) → Q (⋃ a ∈ s, U a)`
- `∀ (ι : Type v) [Fintype ι] (f : ι → α), (∀ i, P (f i)) → Q (⋃ i, U (f i))`

The fixed theorem uses the image of a finite family in one direction and a `Fin s.card` enumeration lifted with `ULift` in the other. Empty families and repeated objects are covered. The index universe stays independent of the object and set universes; this proved conversion eliminates that quantified index without unifying outer universes. The remaining outer binders and universes still require structural correspondence.

Only an exactly matching quantified suffix is converted. The matcher extracts P, U and Q without proving them, rejects extra dependencies, and checks the full suffix against the fixed theorem. Both original complete proposition implications are kernel checked. The `finite-family-reindex` trace records a `forall-suffix` position, before/after expressions, the preserved outer context, index universe and closed proof terms. The standalone theorem uses a fixed `simp only` list for set membership identities; callers supply no rules or proof programs.

### Prime-product cardinality

For an arbitrary type α and arbitrary property `Q : ℕ → ℕ → Prop`, the host uses the fixed equivalence between:

- `∀ [Fintype α] (p q : ℕ), _root_.Prime p → _root_.Prime q → Fintype.card α = p * q → Q p q`
- `∀ (p q : ℕ), Nat.Prime p → Nat.Prime q → Nat.card α = p * q → Q p q`

The matcher recognizes exactly the six binders on the first side: the `Fintype α` instance, p, q, the two prime assumptions, and the cardinality equality. Q is the entire remaining proposition, so it may contain further implications and depend on p, q and preserved outer parameters. It must not depend on the removed finite instance or assumption proofs. The matcher rejects extra dependencies and checks the complete suffix against the fixed theorem before using it. Outer binders and rigid universes still require structural correspondence.

The conversion uses `Nat.prime_iff` for the two prime predicates. Their nonzero consequences prove `p * q ≠ 0`; together with the given cardinality equality, this proves `Nat.card α ≠ 0` and hence `Finite α`. Only then does the fixed proof construct a `Fintype α` instance and relate the two cardinalities with `Nat.card_eq_fintype_card`. This finite instance is derived inside the checked conversion, not added as an assumption. The nonzero step is necessary because infinite types have `Nat.card α = 0`. There is no general finite-instance synthesis or arbitrary arithmetic search.

The rule has no group assumption and does not use a theorem about groups of order p*q or prove Q. Full original propositions are related by two kernel-checked implications. The trace retains the fixed suffix conversion, its context, expression identities and proof terms. Other binder arrangements, cardinality expressions and prime predicates are supported only when they match this fixed template definitionally; otherwise correspondence remains unknown.

### Proper finite subobjects

The full `task-fidelity-v2` comparison also recognizes the exact Finset suffix
`∀ s, (∀ a ∈ s, a < ⊤) → Q s` and converts it to
`∀ s, (∀ a ∈ s, a ≠ ⊤) → Q s` with the host-owned Lean theorem
`finiteProperFinsetIff`. The theorem requires only `PartialOrder` and `OrderTop`,
and the matcher rejects conclusions that depend on the premise proof or any
condition other than strictness against top. The resulting trace uses
`finite-proper-condition`; it is then eligible for the existing finite-family
reindexing rule. Non-strict conditions such as `a ≤ ⊤` remain unsupported.

### Fixed nonzero finite cardinality

The full `task-fidelity-v2` comparison recognizes the suffix
`∀ [Fintype α], Fintype.card α = n → Q` when `n` is a closed natural-number
expression for which the Lean kernel can prove `n ≠ 0`. It converts it to
`Nat.card α = n → Q`. The conversion derives `Finite α` from the nonzero
cardinality before constructing `Fintype.ofFinite α`, and rejects conclusions
that depend on the removed finite instance or cardinality proof. Zero values,
open or unproved nonzero expressions, and instance-dependent conclusions remain
unsupported. The trace uses `finite-cardinality-value` with the
`cardinality-nonzero` side condition.

### Center of a product group

The v2 task-fidelity path recognizes the exact equality
`Subgroup.center (G × H) = (Subgroup.center G).prod (Subgroup.center H)` and relates it to
`Nonempty (Subgroup.center (G × H) ≃* (Subgroup.center G) × (Subgroup.center H))`.
The fixed Lean theorem constructs the multiplicative equivalence from the subgroup equality
using `Subgroup.prodEquiv`; in the reverse direction it uses `Subgroup.center_prod`.
Only this center-product template is accepted, with outer binders preserved. The trace uses
`group-center-product`, records the full conclusion and its closed bidirectional proof, and has
no side conditions. Other subgroup equalities and abstract isomorphisms remain unsupported.

### Boolean false as a proposition

Lean's lowercase `false` can elaborate as `Bool.false` coerced to `Prop`, namely `Bool.false = Bool.true`. A separate fixed theorem relates this proposition to `False`. The host converts only this recognized final leaf and lifts the proof through the preserved universal binders. It does not evaluate arbitrary Boolean conditions or turn arbitrary contradictory propositions into `False`. The usual `¬ P` and `P → False` already match definitionally; this rule handles the distinct Boolean coercion.

## Call the comparison API

```ts
const receipt = await compareFormalizationReference(freshDirectory, {
  candidateSource,
  referenceSource,
  environment: 'standard', // or the pinned 'mathlib'
  pairs: [{ candidateTarget: 'Candidate.answer', referenceTarget: 'Reference.answer' }],
}, { env: process.env, timeoutMs: 60_000 });
```

Cover every target on each side exactly once. Use a new directory and a nonnegative timeout. A source or context restriction produces a saved `not-established` result. To check the recorded evidence and bindings offline, call `assertFormalizationReferenceResult(input, receipt)`.
