English · [简体中文](./RESULTS.md)

# IMO 2026 Per-Problem Public Results Comparison

As of `2026-10-24`, TheoremOS has completed **6/6 problems** and **15/15 original goals** for IMO 2026 Q1–Q6. The table below compares our local verification records against publicly available first-party reports; passes reported by other teams are author-reported and were not recompiled by us.

All durations are reported in **minutes** rounded to two decimal places. **Bold** indicates the smallest disclosed time in each column within a table; total time is compared only across complete 6-problem records. Numbers correspond to problems accepted by our local verifier or reported as passed by their authors; timing methodologies differ across teams, so this table is **not** a speed ranking under a uniform budget.

Totals prefer each report's stated total; ours uses exact raw records, and AxiomProver's total is summed from its per-problem entries. Individual entries are rounded independently, so totals may differ slightly from the sum of displayed values; `≈` denotes an author-reported approximation. MIDAS 1.1 counts only its 3 solved problems.

## Identical Formal Statements

Our formal statements are pinned to `humanfia/imo2026@834c01f2ecac89b648759b1c95bc6180b0ede149`. The six statement files for Humanfia, AxiomProver, Hardy Appendix, and Dirac are byte-for-byte identical to this commit; EonMath differs only by one extra provenance comment line. The main table below aligns strictly on this shared formalization.

| Method | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Total (min) | Solved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **[TheoremOS + GPT-5.6](https://github.com/HuggingMath/theorem-os-harness/tree/main/examples/imo2026/results/20261024) (this repo)** | **17.68** | **72.26** | **114.00** | **13.01** | 19.25 | **49.36** | **285.55** | 6/6 |
| [Humanfia + GPT-5.6](https://github.com/humanfia/hoa-qed/blob/1c918ec9a96c7751ce9c283304e1aebd7ffb19a3/imo2026/README.md) | 38.10 | 100.40 | 187.10 | 58.70 | 46.50 | 66.90 | 497.70 | 6/6 |
| [Humanfia + Kimi-K3 / Codex](https://github.com/humanfia/hoa-qed/blob/1c918ec9a96c7751ce9c283304e1aebd7ffb19a3/imo2026/README.md) | 87.10 | 224.30 | 343.70 | 75.60 | 91.90 | 212.40 | 1034.90 | 6/6 |
| [AxiomProver](https://github.com/AxiomMath/IMO2026/blob/c5a6a089d06d3619afe7ff45c5ccab9e2a30d5d2/README.md) | 24.00 | 360.00 | 869.00 | 39.00 | 65.00 | 139.00 | 1496.00 | 6/6 |
| [Hardy (AxiomMath Appendix track)](https://github.com/pramaana-labs/imo2026-lean/blob/788fddc53c463d5d40d4680fb9bfd7b0f96f1063/README.md) | 20.43 | 173.00 | 184.00 | 16.33 | 31.15 | 112.00 | ≈537.00 | 6/6 |
| [Dirac](https://github.com/Boundless-Intuition/IMO2026/blob/37259237016275044e3905e8d537efd0eead74d2/README.md) | 29.08 | 80.30 | 130.47 | 15.98 | **18.18** | 164.08 | 438.10 | 6/6 |
| [EonMath (informal + formal)](https://github.com/MechMath/IMO2026/blob/47ff510110dd400c98aee2ead3be0f53f7b8ba04/README.md) | 74.13 | 244.58 | 305.80 | 60.58 | 141.65 | 351.68 | 1178.43 | 6/6 |

## How to Interpret Results and Timings

- **TheoremOS**: `gpt-5.6-sol`, `xhigh`, 4 workers per problem. Local independent Lean kernel acceptance is `official: false`; all 15 goals pass with zero `sorry`, zero `admit`, and no remaining goals. Reported times are the **union of confirmed successful API intervals** along the selected winning chains, totaling `285.55` minutes; Q2 includes both fresh and resumed runs, and Q3 includes work before and after an in-run upgrade. System repairs, tool/Lean waiting, failed or unconfirmed responses, and abandoned historical attempts are excluded—these numbers **cannot** be used to estimate a single-run success rate.

- **Humanfia**: Both the GPT-5.6 and Kimi-K3 rows reflect author-reported "API time consumption"; it is not specified whether overlapping concurrent intervals are unioned or summed across sessions. Kimi uses a hybrid of K3 workers and a Codex reviewer (default `gpt-5.5/xhigh`, though exact per-run winning configurations are not disclosed separately). The GPT script uses `gpt-5.6-sol/max`, which also differs from our `xhigh`. Both tracks publish six Lean proofs and verification scripts.

- **AxiomProver**: Authors publish six Lean proofs; their README lists `AXLE okay=True` for all six problems and states they passed local Comparator checks. Reported minutes are not defined as API time, wall-clock time, or summed parallel time.

- **Hardy**: Uses the AxiomMath-statement track from the Pramaana Labs report appendix; authors state all proofs were checked with Lean and Comparator. Do not conflate this with their separate Panini end-to-end autoformalization track's runtime or cost. Values in the table are appendix runtimes, reported as `≈537.00` minutes in total.

- **Dirac**: Boundless Intuition authors report six machine-checked Lean proofs on the same AxiomMath statements with Comparator verification instructions; reported runtimes total `438.10` minutes.

- **EonMath**: Repository name `MechMath`. The main table uses the authors' combined informal + formal proof total; for the formal proof portion alone, Q1–Q6 are `28.30`, `147.25`, `160.33`, `18.85`, `24.47`, and `24.07` minutes. Authors publish source code stating zero `sorry`/`admit` and only the three standard axioms; neither timing definition is directly equivalent to our confirmed API interval union.

These reports do not share a uniform model, concurrency level, budget, retry policy, or historical-attempt scope; this table does not compute speedup ratios and does not claim that our collaboration strategy outperforms other methods. Public source code and author verification statements from external teams do not imply independent recompilation by us.

## Other Formalizations and Historical Reports

The table below involves different or not-yet-verified-equivalent formalizations and cannot be treated as acceptance results on our 15 pinned original goals. MIDAS 1.1 is a historical baseline from the MIDAS 1.2 report (failed budgets for its three unsolved problems are undisclosed); `math-ai-org` marks each problem only as `Proved` without disclosing model, timing, or budget. Undisclosed values are not counted as failures.

| Method | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Total (min) | Solved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [MIDAS 1.2 (different formalization)](https://github.com/midas-intelligence/IMO2026/blob/b476065a0a88a56ef8bb98e7ae5a9b33d6d12fd9/README.md) | **35.00** | **141.00** | **238.00** | **35.00** | **53.00** | **88.00** | **590.00** | 6/6 |
| [MIDAS 1.1 (historical baseline)](https://github.com/midas-intelligence/IMO2026/blob/b476065a0a88a56ef8bb98e7ae5a9b33d6d12fd9/README.md) | 154.00 | Unsolved | Unsolved | 84.00 | 431.00 | Unsolved | 669.00 (3 problems only) | 3/6 |
| [math-ai-org (method undisclosed)](https://github.com/math-ai-org/IMO2026/blob/a8912f36ed4f0a658bf5cc640daf8b1f88a50f48/README.md) | Proved / time undisclosed | Proved / time undisclosed | Proved / time undisclosed | Proved / time undisclosed | Proved / time undisclosed | Proved / time undisclosed | Undisclosed | 6/6 |

We also found public solution files in `dots-IMO2026` and `claude-opus-5-imo2026`; sampled files contain natural-language proofs without per-problem formal verification or independent grading evidence, so they are not recorded as Lean passes. This was a bounded public search; omission does not imply absence of results.

## Proofs and Provenance

Our complete proofs, frozen statements, dependencies, verification summaries, and timing breakdowns are archived in [`results/20261024/README.md`](results/20261024/README.md). Verification summaries were distilled from existing receipts; proof hashes match the original receipts without re-running models or Lean during compilation of this summary. Machine-readable data is available in [`results/comparison.json`](results/comparison.json).

All external methods link to pinned commit READMEs read at the time of compilation so later edits do not silently shift references. Statement alignment checks only public statement files; pass statuses are recorded according to each source's evidence type. Natural-language references kept below for potential future independent grading:

- [studio-dots-ai/dots-IMO2026](https://github.com/studio-dots-ai/dots-IMO2026/blob/710efb9fb6b33c350e1be37ac2d3a3509a4fe7b7/Problem1.pdf): lacks comparable per-problem formal verification.
- [changjonathanc/claude-opus-5-imo2026](https://github.com/changjonathanc/claude-opus-5-imo2026/blob/fbd6061c248eb62698246cb4d89b7ee3ce8709c7/p1.txt): lacks comparable per-problem formal verification.
