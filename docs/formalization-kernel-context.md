# Kernel statement context

`formalize` and v2 model evaluation default to `kernel-v3`. The Lean exporter captures the complete local meaning of each target and a bounded view of the imported library. The request records the protocol in `contextProtocol`. Evaluation records it under `configuration`.

Each observed target retains its readable type, imported constants, references and binder dependencies. Its optional `context.semantic` has this structure:

```json
{
  "schema": "theorem-os.lean-statement-semantic.v1",
  "rawType": "<Lean pp.raw expression>",
  "kernelType": ["const", ["str", null, "True"], []],
  "localMeaningClosure": []
}
```

`rawType` uses Lean's raw expression printer rather than the ordinary delaborator. `kernelType` serializes the elaborated closed expression, preserving constant names, universe arguments, implicit applications, binder kinds, lets, projections and literals. Binder display names and metadata are omitted. Universe parameter names are replaced by their positions in each declaration's parameter list. These rules provide a stable structural encoding; they do not reduce expressions to a mathematical normal form or prove equivalence.

Names preserve their structure: `null` is anonymous, `["str", parent, component]` is a string component, and `["num", parent, decimalString]` is a numeric component. Natural literals and indices use decimal strings so values above JavaScript's safe integer range remain exact. Expression tags are `bvar`, `sort`, `const`, `nat`, `string`, `app`, `lam`, `forall`, `let` and `projection`. Universe tags are `zero`, `succ`, `max`, `imax` and `param`. Free variables or unresolved expression/universe metavariables cause export failure.

The local closure follows constants from the target type, then local declaration types and non-proof definition values. An entry records `name`, `kind`, `rawType` and kernel `type`. A non-proof definition additionally records raw `rawValue` and kernel `value`. Local predicates therefore retain their defining expressions. Theorem proof bodies and values whose type is a proposition are excluded; unused local definitions are not added. Imported constants remain exact named references to the pinned environment and retain the existing imported-definition context.

Generated declarations reached from definition values are recorded by their actual Lean names and constant information. The exporter does not infer generated relationships from name spelling or fold distinct declarations into one identity. Unsupported local declaration kinds fail explicitly rather than publishing a partial closure. This increment does not expand candidate source admission: custom structures, inductives, opaque declarations, notation and metaprogramming remain excluded by the existing formalization admission checks.

`kernel-v2` and `kernel-v3` include `context.structures` with direct field projections.

```json
{
  "schema": "theorem-os.lean-statement-structures.v1",
  "entries": [
    {
      "name": "ConnectedSpace",
      "class": true,
      "fields": [
        { "name": "ConnectedSpace.toPreconnectedSpace", "type": "<Lean projection type>" },
        { "name": "ConnectedSpace.toNonempty", "type": "<Lean projection type>" }
      ]
    }
  ]
}
```

Each entry corresponds to a structure in the target's `context.constants`. Lean reports the field name and type, including direct parent projections such as `ConnectedSpace.toNonempty`. Expansion stops at that level. An empty `entries` array means none of the exported constants was an imported structure.

When the meaning of a field depends on another definition, read it in the pinned environment. The backtranslator and reviewers receive this structure information from the checked candidate snapshot.

## Required and optional observations

| Protocol | Required observations |
| --- | --- |
| `kernel-v1` | Semantic context and complete local definitions |
| `kernel-v2` | The v1 fields plus structure context, including an explicit empty list when applicable |
| `kernel-v3` | The v2 fields with an explicit `context.omitted` list for optional imported detail that exceeds the bounds |

The local semantics must fit within the 4 MB report limit. Under `kernel-v3`, imported-library detail has a separate 240,000-byte budget. The host records omissions for definitions above 12,000 bytes, constants beyond the 256-constant or byte limit, structures whose fields exceed the remaining budget and unfinished traversal at depth two. A missing required observation blocks approval.

The review reading view preserves these omissions. A direct imported name already listed in `context.omitted` is repeated in `importedLibrary.unavailableDirectNames` without disabling the reading view or inventing an observation. Reviewers must inspect the exact pinned-library declaration when its meaning is needed, or leave the comparison unresolved. Unexplained missing direct names still use the complete-input path. Complete target and local semantics remain inline in either case.

The backtranslator and reviewers use the frozen observations. They can quote raw types and values, local names, compact kernel expressions and observed structure or projection names and types. Evidence binds these fragments to the snapshot, source, compiler query and environment. Saved requests retain the protocol and query they recorded, including configurations that omit the protocol field.

## Exporter and environments

The encoder and closure algorithm were adapted from [AutoformBot skeleton_probe.lean](https://github.com/facebookresearch/autoform-bot/blob/53f84a05a77e3f0780e0735e0b618d3abee60554/autoform_cli/probes/skeleton_probe.lean). The source attribution and MIT terms are in [third_party/autoform-bot-LICENSE.txt](../third_party/autoform-bot-LICENSE.txt). TheoremOS retains its own source admission, isolation, evidence identities and proof acceptance workflow.

For current projects, use the [pinned task environments](../src/math/leanTaskEnvironment.ts). The exporter also supports Mathlib on Lean 4.8.0. `recordedLeanTaskEnvironment` resolves saved evidence by its recorded environment digest.
