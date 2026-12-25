# Source-aware semantic review

A new [model evaluation](formalization-evaluation.md#run-a-model-review) uses v2 to review a fixed Lean candidate. The host records a primary review and requests a second judgment when the evidence needs checking. The [independent generation workflow](formalization.md#optional-independent-review-workflow) shares the semantic contract and requires approval from every configured reviewer.

| Frozen field | Default for a new v2 model run | What the reviewer checks |
| --- | --- | --- |
| `configuration.contextProtocol` | `kernel-v3` | Target types, local definitions, instance selection, imported projections and any omitted library detail. [Kernel context](formalization-kernel-context.md) |
| `configuration.fidelityPolicy` | `task-preserving-v2` | Whole-claim scope and guarded Lean correspondence for each approval. [Whole-task fidelity](formalization-fidelity.md) |
| `evidenceVersion` in each review | `source-readings-v1` | Competing source readings, concrete mismatches and conversions in both directions. |

## Review and recheck

1. Match the source to a [pinned environment](#source-environments). Erase proofs, elaborate the statement and complete definitions, and export the target types, imported definitions, binders and inferred instances. An unavailable observation completes the case as `unknown` with diagnostics.
2. The primary reviewer checks `domains`, `assumptions`, `conclusions`, `definitions`, `quantifierScope` and `instanceCoherence`. For a proposed approval, the host checks the [correspondence between whole claims](formalization-fidelity.md).
3. Recheck a rejection, an unresolved judgment, ambiguous readings, an equivalence conversion, a scope or instance concern, or an unestablished correspondence. Nested quantifiers in hypotheses, instances sharing a dependency and missing definition exports also trigger a recheck. [Routing rules](../src/math/formalizationReviewV2.ts)
4. The backtranslator receives only the Lean snapshot and its digest. The rechecker receives the original problem, the snapshot and that translation. The primary judgment stays private. Each role runs in a separate session.
5. Different verdicts yield `unknown`. Two rejections need at least one shared mismatch aspect (`shared-mismatch-aspect`). An approval requires every applicable host correspondence check to succeed. The receipt records `reviewAgreement.sharedMismatches` and `aspectDisagreements`. The run reports `disagreementCases` and `aspectDisagreementCases` separately. [Verdict resolution](../src/solver/formalizationReviewV2.ts)

### Inspect a review

Open the role's `INPUT.json`. For primary and recheck roles the snapshot is at `observation.snapshot`. For backtranslation, `targets` is at the root. Read each target's `context.type` and `context.bindings` for the actual type, binder dependencies and conclusion. `ROLE.md` gives examples of reading long fields in pages.

Each of the six checks needs at least one entry in `correspondences` (6–128 total). Use `aspect`, `originalFragment`, `candidateFragment`, `relation`, `explanation`, `forwardArgument`, `reverseArgument`, `sourceReadings` and `mismatchEvidence`. Quote contiguous text verbatim, preserving spaces and newlines after JSON decoding. The host matches the quotes against the original and the candidate or observed type data. [Evidence schema and validation](../src/math/formalizationSemanticReview.ts)

| Relation | Evidence |
| --- | --- |
| `direct` | Explain the correspondence under all supported readings. |
| `equivalent` | Give both conversion arguments under the stated assumptions, including boundary cases. |
| `mismatch` | Supply `sourceClaim`, `candidateClaim` and `separationArgument` in `mismatchEvidence`. Show where the complete claims differ under every supported reading. |
| `unresolved` | Identify the missing evidence or the competing readings that give different answers. |

Set `mismatchEvidence` to `null` for the other relations. Use `sourceReadings: []` for an unambiguous source. Otherwise give at least two distinct readings, each with `mathematics`, `relation` (`faithful`, `mismatch` or `uncertain`) and an `argument` explaining its textual basis and the comparison. Mixed readings leave that correspondence unresolved. A separate mismatch can still justify rejection.

For each aspect a mismatch takes precedence, followed by an unresolved item (`uncertain`), then `faithful`. Approval requires six faithful checks, rejection requires a mismatch, and `unknown` requires an uncertain check. Quote validation binds the evidence to the input. Reviewers still need to justify the mathematical reasoning.

### Check the scope of a conversion

- Compare dependencies of quantified variables. Independent universal binders can change order when their types permit it. A premise on a whole structure can impose stronger obligations than a premise on one pair.
- Inspect inferred structures. A subring may use a separate `CommRing` instance even when a `Field` argument exists. A function space with the product topology can give a different convergence claim from uniform convergence.
- Check the complete implication. Reversing equality, replacing a unique value by its definition or transporting a subfield along an embedding can preserve the claim. Show how to recover any removed assumption. For a change between integers and naturals, check sign, zero and the operations in both directions.
- A false source can have a faithful translation. To establish a mismatch, compare the two claims under their actual assumptions. Record suspected source errors in the explanation and preserve the supplied label.

## Source environments

`--environment auto` selects `mathlib-4.8` for `leanprover/lean4:v4.8.0` and `mathlib` otherwise. Explicit choices are `standard`, `mathlib` and `mathlib-4.8`. An unknown toolchain, incompatible version or unsupported Mathlib revision leaves the observation unavailable.

| `revisionBasis` | Source of the revision |
| --- | --- |
| `supplied-provenance` | Exact `sourceMathlibRevision` from provenance |
| `runtime-pin-for-source-toolchain` | Runtime's fixed Mathlib revision for the selected environment |
| `no-mathlib` | Standard library environment without Mathlib |

Set task-local `ELAN_HOME`, `PATH` and `DEEPSCIENTIST_MATH_TRUSTED_CACHE_ROOTS` for the matching toolchain and sealed, read-only dependencies. Lean 4.8 uses Mathlib `b5eba595428809e96f3ed113bc7ba776c5f801ac`, the archived Git manifest and `.lake/build/lib`. Its isolated compiler receives a read-only path manifest for Lake 4.8. [Pinned environments](../src/math/leanTaskEnvironment.ts)

## Evidence and resume

Keep `request.json`, `state.json`, `observations/`, `elaboration/`, `roles/`, `role-receipts/`, `receipts/` and `decisions.json` together. Case receipts bind the observation and role output hashes. [Resume the review](formalization-evaluation.md#resume-and-interrupted-cases) with its original build and settings. The host verifies and reuses completed roles, so an interrupted recheck can continue from a saved primary review.

`output-feedback/<attemptId>/` records missing or invalid output and the corrections sent to a role. A completed turn with invalid output continues in the same thread. Check the next message digest for corrections sent after the turn closed. A valid `unknown` is complete. An interrupted role stays pending even when it wrote a file. Usage snapshots are cumulative within each thread, so count the latest total once.

## Offline replay

Use [the replay command](formalization-evaluation.md#offline-replay) with `--protocol v2` and a file in this format.

```json
{
  "schema": "theorem-os.formalization-review-replay.v2",
  "bundleDigest": "<64 hexadecimal characters>",
  "observations": [],
  "roles": []
}
```

Copy the exact `observations/<caseId>.json` for each case. Each role entry contains `caseId`, `role` (`primary`, `backtranslate` or `recheck`) and the original `OUTPUT.json` object as `output`. Digests bind the role input, including the independent translation on recheck. The host validates saved outputs once. Missing observations or required outputs leave a pending case in `caseErrors`. An unavailable observation completes as unknown without role outputs. Duplicate or foreign identities fail validation.

## Measuring changes

Compare version matching, structured correspondence and independent rechecks on disjoint source families. Record coverage, unknowns, false acceptance, false rejection and model calls alongside [label agreement](formalization-evaluation.md#read-the-metrics). Injected adapters and replays are preset integration evidence. Reserve an uninspected test split for generalization estimates.
