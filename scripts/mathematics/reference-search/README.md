# Search and read references for a research run

This adapter adds mathematical search and document reading to a local copy of the deep-research helper. It needs the helper's Python source directory and an interpreter with its dependencies installed. The [installer](install.py) copies the required modules, launcher, [source policy](reference-search-policy.py) and [provenance registry](reference-source-provenance.json) into the destination. `reference-search-manifest.json` records their hashes.

## Install and search

Run from the repository root. Replace the paths with a new tools directory, your helper and its Python interpreter. Point the research run at the installed `reference-search` launcher.

```bash
tools_dir=/absolute/path/to/new/reference-tools
helper_python=/absolute/path/to/python
python3 -B scripts/mathematics/reference-search/install.py \
  --dest "$tools_dir" --research-script /absolute/path/to/deep-research/scripts/research.py \
  --python "$helper_python"
search_tool="$tools_dir/reference-search"
"$search_tool" --help
```

Choose one absolute scratch directory for the run. Put `--run-dir` before the command and reuse it for every search and read. This keeps the cache, source snapshots and REF identifiers together across changes of working directory. Directory precedence is `--run-dir`, `DRBENCH_RUN_DIR`, then `DEEP_RESEARCH_RUN_DIR`. Help works without a directory.

```bash
refs_dir=/absolute/path/to/worktree/.scratch/reference-search
"$search_tool" --run-dir "$refs_dir" search '"heat kernel" estimates' \
  --target 'compact Riemannian manifold' --limit 6
```

Quote exact phrases and use `--target` for the mathematical object. Ordinary searches accept a target by itself. Specialized searches with `--artifact` or `--proof` require the full set of arguments shown by `search --help`. For independent queries, use `search-batch PLAN.json --workers 2` with a short `reason` beside each `query`.

## Choose and read a source

Replace the example REF with a returned identifier. Use the offsets or line numbers from each result to continue reading. `follow` returns further unread leads.

```bash
ref=REF-0123456789ABCDEF
"$search_tool" --run-dir "$refs_dir" read "$ref"
"$search_tool" --run-dir "$refs_dir" find "$ref" --term 'heat kernel' --offset 0
"$search_tool" --run-dir "$refs_dir" open "$ref" --start-line 1 --count 80
"$search_tool" --run-dir "$refs_dir" follow "$ref" --direction references --limit 4
```

| Field | How to use it |
| --- | --- |
| `matching`, `background`, `low` | Read matching documents first. A background paper can cover the concept without discussing the requested object. Low-relevance web results appear under `low_relevance_results`. |
| `recall_checks.unmatched_query_terms` | Check missing qualifiers in the full proof. Two distinct matching documents, or one with `--limit 1`, can satisfy discovery even if snippets omit unquoted modifiers. |
| `automatic_discovery_paused_for_reading` | For an ambiguous unquoted query, two distinct readable topic papers can pause expansion. Status stays `partial` and `partial_topic_only` marks partial matches. Use the papers' terminology for follow-up searches. |
| `content_scope` | `full_text` identifies extracted PDF or arXiv HTML, `page_text` a publisher page, and `abstract` a summary. Inspect the relevant passages and hypotheses before citing a claim. |
| `academic_read_attempts` | Review which locations were tried and where reading failed. `read REF --refresh` can retrieve a fuller version while preserving earlier snapshots. |

## Coverage, versions and retries

[Discovery](campaign_reference.py) sends the original query and target to arXiv and OpenAlex. Only explicitly quoted phrases receive exact-phrase treatment. Mathematical searches can make up to four broader academic requests before general web fallbacks. The DuckDuckGo HTML fallback caps each connection and read at four seconds or the helper's shorter timeout.

Provider errors, including arXiv Atom service errors, are recorded separately from empty results. Use `--retry-failed` to retry recorded failures and reuse successful branches. Use `--refresh` for a new bounded search. The helper and adapter hashes identify the search cache. Existing REFs and source snapshots remain readable.

[Document reading](academic_read.py) checks explicit arXiv IDs and versions across PDF, HTML and abstract links. Different explicit versions and an unversioned listing occupy distinct slots. For DOI or OpenAlex records the reader tries up to two recorded open-access locations and the DOI, prioritizing document text over abstracts. A recorded arXiv location can supply the matching PDF, HTML and abstract. See the saved attempts for the actual locations read.

The campaign excludes answer sources, including mirrors, redirects and cached identities. The registry separately holds `unverified` sources pending provenance checks. Update it from source metadata and install a new bundle, or pass `--source-provenance FILE` to the installer. The policy checks identities before assigning REFs, sending requests or reading cached bodies.

## Offline checks

The [Vitest entry](../../../tests/campaignReference.test.ts) runs the Python suite against recorded and synthetic responses. [Fixture provenance](../../../tests/fixtures/campaign-reference/provenance.json)

```bash
bun x vitest run tests/campaignReference.test.ts
```

With the helper installed, exercise the frozen bundle offline. Each replay script takes the same two arguments. Use a separate output file for each one.

```bash
"$helper_python" -B tests/campaign_reference_replay.py \
  --bundle "$tools_dir" --output /absolute/path/to/reference-replay.json
```

Additional replays cover [reading](../../../tests/campaign_reference_reader_replay.py), [open access](../../../tests/campaign_reference_oa_replay.py), [versions](../../../tests/campaign_reference_versions_replay.py), [request counts](../../../tests/campaign_reference_efficiency_replay.py), [topic matching](../../../tests/campaign_reference_topic_replay.py), [recovery](../../../tests/campaign_reference_topic_recovery_replay.py), [transport](../../../tests/campaign_reference_transport_replay.py) and the [full workflow](../../../tests/campaign_reference_workflow_replay.py).
