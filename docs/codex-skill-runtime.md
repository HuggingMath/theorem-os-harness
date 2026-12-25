# TheoremOS proof workflow

The CLI and workbench run Lean proof searches in an isolated checkout. The host freezes the original targets, the Lean environment and the research Skill. A solo researcher or a Codex team edits the permitted files. After the writers stop, the host checks every original target independently. [Acceptance](solver-modules.md)

## Codex configuration

For `bun run math run`, select an authenticated profile with `--harness-profile DIR`. If omitted, the CLI looks for a saved profile on resume, then `CODEX_HOME`, then `~/.config/deepscientist/math-sol-codex`. Select the Codex binary with `--codex FILE` or `--harness-executable FILE`. Supplying different values for the two flags raises an error.

Team runs and runs with an explicit profile or executable pin the Codex binary, profile configuration and any declared model catalog. Use the same files to resume. Teams require a Responses provider. For a shared token limit use a metered provider such as Sub2API or the Web relay. Set `--max-total-tokens 0` for direct Responses profiles without request accounting. [Launch settings](../src/solver/run.ts) · [Resume checks](../src/runtime/researchHarness.ts)

The workbench builds a separate profile for each run from the selected provider and account settings. [Web providers](web-workbench.md#配置兼容-responses-api-的服务)

## Start and resume

Run `bun run build --state-root EXTERNAL_BUILD_DIRECTORY` and pass the resulting `buildManifestRef` to the solver.

```sh
bun run math run \
  --workspace NEW_PROBLEM_WORKSPACE --task-file TASK_FILE \
  --output NEW_RESULT_FILE --build-manifest BUILD_MANIFEST
```

Use `--workers 1` for a solo run. By default the solo session uses a compact prompt with a link to the pinned Skill in the worktree help. Teams use native Skill discovery by default. Select `--skill-loading native` for native discovery or `--skill-loading file` for file-based instructions. [Session options](../src/solver/runOptions.ts)

Use `--startup-only` to prepare the run and check the environment. To start solving or continue an interrupted run, pass `--resume` with the same workspace, output and manifest. The host checks the frozen problem, configuration, provider and environment before restoring the thread. Pending proof checks take priority over new model calls.

## Codex adapter boundary

The [Codex adapter](../src/runtime/codexSession.ts) manages native shell calls, patches, tool feedback, thread resume and compaction. For a declaration lookup, the researcher searches the generated index and pinned source files with `rg`. Use the [knowledge catalog](theorem-knowledge.md) for recorded evidence and dependency metadata.

For sessions metered by upstream receipts, the host resumes with `excludeTurns: true`. When accounting depends on native thread totals, the host requests turn history. If the reply exceeds the 8 MiB stdio frame limit, it retries once with metadata only and reads cumulative usage on the next turn.

The frozen `outputDelivery` setting determines how a report arrives. For structured output, the host validates the completed turn’s final response against `outputSchema` after closing the session. For file delivery, the adapter watches the parent directory, reads the output at request and completion boundaries, and checks its digest after the turn settles.

## Agent-organized proof-writing team

Set the maximum team size with `--agent-team N`. The default is 4 and the range is 2–8, including the Lead.

```sh
bun run math run --agent-team 3 \
  --workspace NEW_PROBLEM_WORKSPACE --task-file TASK_FILE \
  --output NEW_RESULT_FILE --build-manifest BUILD_MANIFEST
```

- **Route approval.** With `--plan-approval`, the Lead publishes an initial route during a read-only planning turn. Inspect the version with `inspect --format plan` and approve it with `edit --approve-plan VERSION`. The host starts a proof thread in the same worktree after approval. [CLI commands](usage.md#5-查看研究状态与审批路线)
- **Roles.** Use the workbench or `--skill-preferred-profiles researcher,engineer,D011` to suggest specialties. The Lead selects members and assigns work using the [Skill role catalog](../skills/theoremos-research/references/team-roles.md).
- **Expertise.** Select an accessible release of a personal Agent or Skill in the workbench. The service freezes its description, inputs, outputs and examples. On the CLI, `--skill-expert-cards-file FILE` takes an array of cards with string fields `assetId`, `version`, `digest` (release SHA-256), `name`, `summary` and `knowledge`. The Lead can reference cards when assigning a task.

Lead assigns at most one writer to each file at a time. When the problem has one editable proof file, one member or Lead writes it while others can research or review. Members use separate scratch files for probes, run local Lean checks and send their findings through Codex. The sources are already in the shared checkout when a member returns. Lead coordinates integration, waits for the remaining members to finish or interrupts them, checks all editable Lean files with `check-lean`, and returns. Once the host confirms the writer process namespace stopped, it freezes the sources and runs independent Lean acceptance on the original targets.

`--max-turns` counts dispatches to the Lead. The elapsed-time budget covers the team and pauses during route approval. A finite token budget counts requests across all members. In-flight requests can finish after the threshold is reached.

## Skill and host responsibilities

The host includes the entire [research Skill](../skills/theoremos-research/SKILL.md) and its references in the build and run identity. It checks a temporary copy before installing it at `.agents/skills/theoremos-research` in the worktree. It verifies the installed files before dispatch and after writer shutdown.

The first dispatch includes the original statement, assumptions, target names, source paths and attachment index. Subsequent turns in the same thread receive current diagnostics, declaration feedback and checkpoint references. A role change, new thread, compaction or host restart brings back the full task.

The host projects available commands and resource paths into `.scratch/theoremos-help.md`. Project tools such as `check-lean --worktree` read the Lean project location from `.scratch/worker-project.json`. A solo researcher hands off a complete candidate by returning or by successfully checking every original proof file once all holes are filled.

### Source freeze and recovery

The [proof lifecycle](../src/solver/skillProofLifecycle.ts) saves source and notes after confirmed writer shutdown. An unconfirmed shutdown quarantines the worktree. Two saved markers let a solo session recover an interrupted check.

| Marker | Recovery action |
| --- | --- |
| `pendingResearchFreeze` | Match the previous HEAD or its single host checkpoint, source digest, problem receipt and environment. Complete the source commit and deliver the check result. |
| `pendingProofCheck` | Match the frozen candidate, finish pending helper checks and verify every original target. The host can finish these checks even when the model budget is exhausted. |

A deterministic source or proof rejection returns corrective feedback. A storage or verifier failure retains the pending work. The [research loop](../src/solver/research.ts) checks recovery state before admitting another writer.

## Independent declaration artifacts

To submit a helper during a solo run, write `.scratch/declaration-submission.json`, stop editing and return.

```json
{
  "declarations": [
    {
      "file": "Submission.lean",
      "name": "Qualified.helper",
      "type": "COMPLETE_CLOSED_LEAN_TYPE"
    }
  ]
}
```

Submit up to 32 declarations with complete types and optional descriptions and premises. The host checks each declaration in an isolated projection of the frozen sources. An unconditional helper must be independent of unfinished goals and unapproved axioms. Its receipt covers the helper alone.

The host writes evidence to `declarations.json` in the runtime directory and feedback to `.scratch/declaration-feedback.json`. Evidence records preserve the source, environment, checked commit, Lean receipts and references. When a manifest would exceed 4,096 records or 32 MiB, the host writes content-addressed segments before publishing the v2 root. The reader verifies each segment’s digest, count and identities.

After saving the result, the host records completion before removing the request. Recovery checks the request and source bytes and can complete cleanup without repeating verification. A cancellation, unavailable environment or storage error retains the request for recovery.

Import the declaration records into a fresh knowledge catalog with the following command.

```sh
bun run math knowledge build --state RESULT.runtime/state.json \
  --output NEW_CATALOG --report NEW_IMPORT_REPORT
```

Each consumer checks the imported declaration in its own environment. To extract a library from a run with no canonical commit recorded, supply an explicit commit.

## Continue from a saved run

Use `--continuation-source-run OLD_RESULT_OR_STATE` to initialize a new team or solo Skill run. The importer captures the source commit, drafts, notes, proof snapshots and usage. It checks available helpers against the destination problem. Search archived team notes with `continuation search` and `--kind research-notes`. Check the hypotheses and scope of each claim before using it.

An interrupted initialization can resume from its frozen capture. For a saved host-scheduled run, use `inspect` to read the original record and the pinned executable to resume it. [Continuation commands](usage.md#4-恢复运行) · [Archived protocols](history/README.md)

## Web workflow

The [workbench](web-workbench.md) starts the verified worker image and checks native team support. Owners can approve the first route and send suggestions to the Lead. Use the observation and receipt views to check the target, source commit, environment and evidence for a result.
