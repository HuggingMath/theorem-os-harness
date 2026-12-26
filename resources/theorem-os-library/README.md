# TheoremOS workbench library

[The release catalog](release/catalog.json) contains 53 Lean modules and 1,964 searchable theorem and definition interfaces. It pins `theorem-os/core` revision `2902dec1e973bd70dad0444a8dc2320cf81d90fd-lean4.37.1-r6` to Lean 4.37.1 and Mathlib `58f6e1abecd1dd1ec62c854c5c1d0aa266502bcf`.

From the repository root, check the version and search for a declaration.

```bash
catalog=resources/theorem-os-library/release/catalog.json
bun run math library-catalog inspect --catalog "$catalog"
bun run math library-catalog search --catalog "$catalog" --query TheoremOS.BooleanCube.sign_sq
```

The catalog records each module's source hash, origin, imports and public declarations. The corresponding source file is `release/objects/<sha256>.lean`. The workbench builds the full library for statement prechecks. Mathlib proof runs install selected modules and their dependencies, then check them in the destination environment. See [module selection and installation](../../docs/library-catalog.md).

## Sources and licensing

- **44 upstream modules** come from `theorem-os-library` commit `2902dec1e973bd70dad0444a8dc2320cf81d90fd`. The rights holder licenses the listed modules and their TheoremOS adaptations under AGPL-3.0-only. The grant is limited to the listed sources. Preserve the attributions, source references and notices. [Grant](REDISTRIBUTION.md) · [Paths and hashes](upstream-grant.json)
- **Nine locally authored modules** use the [project license](../../LICENSE). They cover finite sums, polynomial roots, convexity, inequalities, counting, Gram matrices, congruences, divisibility and finite moments. Host-authored library-spec runs checked them without a solver model. Extraction with `keepOriginals` preserves the submitted source. Each `origin.kind = run` record includes the run ID, commit and receipt digest. [Authored sources and notes](authored/TheoremOS/) · [Checks and provenance](authoring.json)

## Matching licensed inputs to installed sources

Follow [compatibility.json](compatibility.json) from the licensed inputs to the release bytes. Local imports use `Submission.Library.TheoremOS.*` while declaration names retain their original namespaces. Upstream `Sources:` notes are preserved.

1. [The Lean 4.33 patch](lean4.33.0.patch) records proof adaptations after import renaming. The grant identifies the r4 inputs. Use the catalog's `sha256` to locate a current source object.
2. [The Lean 4.36 patch](lean4.36.0.patch) records changes to ten upstream modules and the local `Analysis/FiniteInequalities`. `previousEnvironmentUpgrades` pairs the r4 and r5 hashes. The body of `TheoremOS.Probability.pmfMixture` now constructs the uniform PMF with `PMF.ofFintype`. Its type and all indexed statements are preserved.
3. [The Lean 4.37.1 patch](lean4.37.1.patch) qualifies the Fourier names in `Analysis/LittlewoodPolynomial` with `AddCircle`. `environmentUpgrade` pairs the r5 and r6 hashes.
4. In `authoring.json`, `sourceSha256` identifies the submitted copy, `compilation` describes the release build and `history` retains earlier compilation records. Only `Analysis/FiniteInequalities` differs from its authored copy.

All 53 modules were recompiled for this release. The recorded `#print axioms` checks over all 1,964 interfaces report only `propext`, `Classical.choice` and `Quot.sound`.
