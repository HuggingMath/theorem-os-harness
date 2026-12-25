# Formalization planning contract

This contract applies to the optional `--review-mode independent` workflow and historical reviewed requests. The default direct workflow generates and compiles the statement without a separate planning session.

`src/math/formalizationPlan.ts` records a model-authored inventory before Lean statement generation. The version is `theorem-os.formalization-plan.v1`. All objects are strict Zod objects. Each collection contains at most 256 records, every record has a unique safe ID, and each mathematical record links to one or more original source spans.

Each span uses zero-based UTF-16 offsets in the parsed `INPUT.statement`. Copy the exact text and check `statement.slice(start, end) === text`. The end is exclusive. Choose the intended occurrence if text repeats. Preserve whitespace and punctuation. Spans may overlap, but duplicate ranges and offsets inside surrogate pairs are invalid. The frozen statement can contain up to 256 KiB of UTF-8.

The plan fields are:

- `taskKind`: `prove`, `decision`, or `construction`.
- `spans`: `{ id, start, end, text }`.
- `objects`: `{ id, spanIds, description, leanType }`.
- `assumptions`: `{ id, spanIds, mathematics }`.
- `conclusions`: `{ id, spanIds, mathematics, targetNames, assumptionIds }`.
- `definitions`: `{ id, spanIds, mathematics, implementation, leanNames, dependsOn, justification }`.
- `unresolved`: `{ id, spanIds, description }`.

Every conclusion names at least one theorem or lemma to generate. Several conclusions may share one target. Use qualified names without a `_root_.` prefix. Each `assumptionIds` entry must identify an assumption. The `dependsOn` edges must form an acyclic graph of definition IDs. Each reference must resolve and occur at most once per record.

Keep quantified indices, generators and exponents together when they describe one object. Use one `iff` for necessity and sufficiency unless the problem requests separate theorems. Attach proof-method and citation restrictions to the relevant conclusion.

Run these checks in order:

```ts
assertFormalizationPlan(frozenStatement, plan);
assertFormalizationPlanReady(plan);
assertFormalizationPlanCandidate(plan, candidate.source, candidate.coverage);
```

1. `assertFormalizationPlan` checks the structure and exact source spans. A draft can list unclear conventions, missing definitions or uncertain dependencies in `unresolved`.
2. `assertFormalizationPlanReady` requires `taskKind: "prove"` and an empty `unresolved` list. For an open question that only needs a Lean proposition, use [statement-only generation](formalization.md#formalize-an-open-question).
3. `assertFormalizationPlanCandidate` checks the admitted source against the plan. Every theorem or lemma must map to a conclusion, and all planned targets must occur. Mark each local `def`, `abbrev` and named `instance` as `implementation: "new"` with a unique name. Imported declarations may serve several distinct source meanings.

## Preserve the source claim

Keep each domain, hypothesis, quantifier and dependency explicit. Preserve universes and the order of operations. If the source specifies a witness to an equation, retain the witness and equation. For a finite type whose cardinality appears in a natural-number predicate, record the type, its `Fintype` instance and the intended predicate, such as `Nat.Prime (Fintype.card α)`.

Each `coverage` record has `originalText`, `targetNames` and `explanation`. Copy each complete conclusion span verbatim into a record for its targets. A longer paragraph may cover the span. Shorter supplemental quotes must still belong to a conclusion of every target they name. Put domain and definition details in their respective notes. Check coverage against the frozen original as well as the plan.

When enabled, [Mathlib retrieval](formalization-retrieval.md) derives generator hints from the ready plan. Lean checks the generated declarations. Independent reviewers check that the proposed definitions, dependencies and targets capture the source.
