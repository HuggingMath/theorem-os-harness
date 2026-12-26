# Pick a ready task with M3

From the repository root after `bun install --frozen-lockfile`, run:

```sh
bun examples/m3-ready/compare.ts
bun x vitest run tests/m3Ready.test.ts
```

The current CLI has no `component init` or `component check`. To start your own example,
copy this directory to `examples/custom-m3-demo`, edit [search.ts](search.ts), bump the
policy version, and run `bun examples/custom-m3-demo/compare.ts` with your expected order.

The [M3 selector](../../src/solver/modules/search.ts) checks the budget and available
operations. The [research loop](../../src/solver/research.ts) can request only
`direct` and does not dispatch by task ID. Our selector adds a task ID to the
decision for [this driver](compare.ts) to consume. Installing it alone will not
change which task the production solver works on.

Supply a fixed list of uniquely named tasks with mandatory dependencies. A task is
ready when all its dependencies are in the completed set. Missing IDs stay unresolved.
An empty frontier stops the example, even if a cycle leaves work unfinished.
Exclude paused tasks and resolve alternative routes before building this input.

## Compare one change

Keep the graph, input order, four-turn budget and simulated success per turn fixed.
Change only the rule for choosing among ready tasks.

| Rule                              | Order                  | Ready after turn one | Turns to finish |
| --------------------------------- | ---------------------- | -------------------: | --------------: |
| First ready in input order        | side, key, left, right |                    1 |               4 |
| Most tasks made ready immediately | key, side, left, right |                    3 |               4 |

Completing `key` makes both `left` and `right` ready. Completing `side` unlocks
nothing. Ties keep input order. This shows a wider choice of work after one turn.
It measures neither proof success nor elapsed time.
