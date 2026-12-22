# Paper evidence and draft review

## Reproduce a paired table

From the repository root, run:

```sh
bun scripts/mathematics/paperEvidence.ts /path/to/paired-run
```

The command reads `contract.json` and `comparison.json` from the same directory and prints Markdown. Use the single-attempt, two-arm archive format from the model-driven comparison in [the solver report](../research/solver-comparison-2026-12-03.md). Historical plan snapshots, multi-arm trials and repeated trials are not interchangeable with this format.

The table is recomputed from `attempts`, not the cached summary. It matches the contract digest, case IDs, starting `Submission.lean` hashes and recorded Lean versions. Missing or duplicate attempts are errors. Keep the two output digests with the manuscript to identify the inputs. These consistency checks do not authenticate logs or rerun Lean.

Report total time through verdict for **all** attempts, including failures. The faster/tied/slower counts use **only jointly passed** cases. The largest gap and the sum of the remaining gaps show how sensitive total time is to a single case. Do not omit that case from the primary result. Missing usage receipts make the recorded token sum a lower bound. A single run per case cannot establish run-to-run variability or a causal benefit.

## Review an accepted theorem

The paper writer receives the selected Lean source and the existing template. A draft needs a nonempty `theorem`, `lemma`, `proposition` or `corollary` and a nonempty `proof`. The check targets ordinary template syntax, not arbitrary TeX macros. Missing content joins the model's findings for the existing single revision. Outstanding findings after revision leave the draft `pending`.

Before publication, check that the statement is the intended target, that every essential inference is justified, and that the abstract makes no stronger claim. `reviewed` is a draft status, not Lean certification of the prose or evidence of human review.
