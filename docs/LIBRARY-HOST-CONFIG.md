# Host-selected library releases

Set `THEOREMOS_LIBRARY_HOST_CONFIG` to an absolute host-owned JSON path in the process that bootstraps or resumes tasks. Do not put this setting in task JSON, `math.env`, an agent profile, or a receipt. The configuration, release files and source lock must be canonical regular files outside solver workspaces. The host must keep them outside agent filesystem access. The Codex child process does not inherit this setting.

```json
{
  "schema": "theorem-os.library-host-config.v1",
  "releaseDirectory": "/srv/theoremos/releases/approved",
  "manifestSha256": "<trusted 64-character lowercase SHA256>",
  "sourceLakeManifest": "/srv/theoremos/releases/approved/lake-manifest.json",
  "tasks": [
    {
      "taskId": "lean-task-<statement identity>",
      "selection": { "mode": "mapped", "exclusionKeys": ["TriangleFace"] }
    },
    {
      "taskId": "TriangleFace",
      "benchmarkCommit": "<pinned 40-character benchmark commit>",
      "selection": { "mode": "mapped", "exclusionKeys": ["TriangleFace"] }
    }
  ]
}
```

## Validate the release and select modules

1. Put `pack.json`, `library.json`, `verification.json`, `declaration-metadata.jsonl` and `search-index-manifest.json` in `releaseDirectory`. Set `manifestSha256` to the host-approved digest of the search index manifest. The [release reader](../src/math/libraryRelease.ts) checks file sizes and digests, source and import bindings, and declaration coverage. Aggregate results leave individual proof status unknown. Human review is recorded as `unknown`.
2. Point `sourceLakeManifest` at the exact Lake lock bound by the release. The [host reader](../src/math/libraryHostConfig.ts) checks the pinned Lean and Mathlib pair for Lean 4.37.1 or the historical 4.34.1 release, the source lock bytes and the resolved Git dependencies of both environments. The compatibility digest covers each package's name, URL, commit, subdirectory, config and manifest files. It ignores ordering, root package name, scope, branch names and inherited flags. Local path dependencies and unsupported locks fail validation.
3. List each task once. For an ordinary task use the `lean-task-…` identity derived from the formal statement. For LeanEval use the problem ID and pinned `benchmarkCommit`. Use `mapped` with explicit `exclusionKeys` or `{ "mode": "unrestricted" }` for that identity. Missing selections, unknown keys and unmapped direct tasks fail.

[Module selection](../src/math/libraryEffectivePack.ts) removes the excluded modules and every module that imports them directly or transitively. The pack, module list and declaration metadata cover only the remaining modules. If none qualify, `pack: null` still binds the policy. The task checks the installed code in Lean. [Synthetic release fixture](../tests/fixtures/library-release)

The seed commit and receipt record `libraryBinding` with the release manifest, original pack, policy, destination environment, selected pack, module and declaration digests. Disk-backed tasks also bind the dependency identity and exact configuration bytes. Resume and the held-out official gate resolve the host setting again. Create a new task if the binding is missing or any input changes, including whitespace in the host configuration.

### In-memory bootstrap

For an in-memory release, leave `THEOREMOS_LIBRARY_HOST_CONFIG` unset. The host supplies the five artifacts and a `theorem-os.library-task-policy.v1` policy with the task ID, approved manifest hash, release environment, destination environment digest and selection. Verify the locked dependencies before calling [bootstrapLeanTask](../src/math/leanTask.ts).

```ts
bootstrapLeanTask(workspace, input, { artifacts, policy });
```

Combining the host configuration with a raw pack (`libraryPack` or `--library-pack`) or an in-memory policy raises `library_host_sources_conflict`. Combining a raw pack with an in-memory release alone raises `lean_task_library_sources_conflict`.

## Installed knowledge authorization

`prepareLibraryKnowledge` builds a catalog from the verified receipt, selected modules and installed bytes. Ordinary and held-out tasks, including those with an explicit `--receipt-file`, use the same rules. The source context contains only installed library modules and their frozen Lean project configuration. An empty selection yields an authorized empty catalog.

```bash
bun scripts/mathematics/prepareLibraryKnowledge.ts --workspace /absolute/task \
  --output /absolute/fresh/catalog.json
bun bin/math.ts knowledge stats --catalog /absolute/fresh/catalog.json \
  --workspace /absolute/task
```

A packed catalog records `libraryAuthorization` with the generator version, selected release binding, task receipt digest and installed-file-set digest. A declaration carries `libraryMetadata` when it matches the authorized release. Three-file releases have `unknown` status per declaration. Auto declarations need their own checks.

`readAuthorizedKnowledgeCatalog` rebuilds the expected catalog before returning counts, search results or sources. It compares metadata, contexts and all blobs, including unreferenced ones, and rereads source objects after a cache hit. For held-out tasks, the project configuration must match the original bootstrap commit byte for byte, including comments and non-dependency fields.

The host validates `--knowledge-base` at startup, on resume, before copying it into the worktree and when preparing research context. Workers receive the authorized snapshot and its digest. For configured tasks, pass `--workspace` to `knowledge search`, `get`, `source`, `finding`, `dependencies`, `consumers` and `stats`.

### Which inputs can a task use?

| Input | Host policy |
| --- | --- |
| Installed modules, including authorized Auto modules | Search the reconstructed catalog. Access to installed library context requires the current task binding even when `--knowledge-base` is omitted. |
| Historical states, findings, Auto application hints and private Web archives | The receipt authorizes installed files only. Configured preparation rejects these imports and the CLI rejects archive `build`, `enrich` and `pack`. |
| `--continuation-manifest` or `--continuation-source-run` | A host-bound run rejects these with `library_knowledge_history_unauthorized`. |
| `--library-catalog` | The complete [release catalog](library-catalog.md) includes uninstalled modules. A host-bound task rejects it at startup and on access with `library_knowledge_catalog_unauthorized`. |

## Web deployment and release identities

Leave `THEOREMOS_LIBRARY_HOST_CONFIG` unset in the standard Web deployment. The worker uses Lean 4.37.1, can supply a raw pack through [formalizationSeed.ts](../apps/web/formalizationSeed.ts) and has the complete catalog under `/opt/theoremos-library`. A restricted deployment needs a compatible Lean environment, a bootstrap that uses only the approved release, protected read-only configuration in the bootstrap process and filesystem isolation from the complete catalog.

For Lean-Eval, set `benchmarkCommit` to the commit selected by the task’s benchmark profile. Set `manifestSha256` to the digest approved for the library release. The release approval also identifies its source commit. [LeanEval 4.34.1](recovery.md#复现-lean-4341) · [Archived release approval](https://github.com/HuggingMath/theorem-os-harness/blob/20434fca7e7dc5bceb2a320fc7d1eda3e3d271df/docs/LIBRARY-HOST-CONFIG.md#L114-L126)

## Historical three-file releases

Set `"format": "legacy"` to select an approved `legacy-library-binding.json` alongside the original `pack.json`, `library.json` and `verification.json`. In this mode `manifestSha256` pins the mapping's exact bytes; `sourceLakeManifest` remains the exact historical source lock. Omitting `format` or selecting `"release"` keeps the five-file path. Unsupported formats fail.

Generate the mapping in the external Library repository with `python3 ./scripts/legacy_binding.py OLD_DIRECTORY --repository GIT_REPO --out NEW_FILE`. The generator checks the retained artifacts against the recorded Git tree, toolchain, lock and exclusion policy with Git replacements disabled. Review the provenance and approve the resulting mapping hash independently.

The runtime authenticates the three original files, source inventory, committed policy and normalized metadata, then applies the same module filter. Legacy v1 requires successful aggregate replay, control and Sanity summaries. Each declaration retains `unknown` status because the format records only totals. The receipt and Auto parent bindings pin `legacyBindingSha256`. Replacing or removing the mapping invalidates recovery.

## Auto composition and recovery

Set `"autoLibraryDirectory": "/srv/theoremos/auto-authorizations"` in the host configuration before preparing tasks. Use a host-owned writable directory disjoint from task and build workspaces. Keep the registry, pool, build state, full release and configuration outside worker mounts. Changing this setting requires new tasks.

1. `auto-library --phase prepare --challenge-id ID` resolves the mapped parent and freezes the selected modules. Omit `--base-pack`. The host records the request in the external registry and publishes entries by atomic rename.
2. The host checks the parent binding, source hashes, environment, dependencies, imports, namespace and declaration conflicts. Each verified record covers all library files visible to the planner and prover, including unused files. Filename-only records are skipped with reason `provenance`.
3. Each round freezes the complete digests of its selected records. Recovery verifies the snapshots, request and current policy. Before publication, the host compares the cached sources with the verified child receipt.
4. Generated statement, installation and application checks use workspace-specific authorizations. Each record binds the task ID, composed pack, parent and provenance. A derived authorization cannot override a different direct mapping.

For `auto-library --phase pack`, supply `--challenge-id ID --workspace NEW_WORKSPACE` along with the pool, challenge file and output. The host writes a `theorem-os.auto-library-selection.v1` envelope and authorizes the specified workspace. Bootstrap that path with the same source and environment, omitting `--library-pack`. The `autoComposition` inventory identifies the installed declarations. Verification still requires the separate prover and frozen installation checks.

Use `bun scripts/mathematics/autoLibraryHostReplay.ts /absolute/fresh/directory` with Lean 4.34.1 and a manifest-compatible `DEEPSCIENTIST_MATH_TRUSTED_CACHE_ROOTS`. This offline replay uses synthetic release metadata and exercises interruption, recovery, publication, application elaboration and destination evaluation. Set `THEOREMOS_AUTO_REPLAY_PROOF_CACHE` to reuse a dedicated sealed cache.
