---
name: mongodb-vector-integration
description: Implement or run this repository's Atlas-backed search integration tests, shared before/after fixtures, native custom assertions, and configured-collection cleanup.
---

# Search Integration Tests

Read `test/integration/` before editing. `npm test` and
`npm run test:integration` run only search integration tests; do not restore
the removed merge/unit suite without a new request.

## Configuration and Cleanup Boundaries

- `.env.integration` is copied from `.env` with `MONGO_DB=test`, ignored by Git,
  and uses the [shared connection schema](../mongodb-vector-search/SKILL.md).
- Refuse databases other than `test`. An existing `test` database is allowed.
- Before and after the suite, delete both collections named by
  `NEWS_MONGO_COLLECTION` and `BOOKS_MONGO_COLLECTION`, including **all their
  data and indexes**. Do not require ownership markers, tags, or leases.
- Preserve every other collection and all runtime data in `myvectordb`.
  Do not drop the whole database if unrelated collections would be removed.
  MongoDB removes the empty database when no collections remain.
- Verify cleanup on failures as well as successful tests. Do not run concurrent
  suites against the same configured collections.

## Test Structure

- One `before` hook cleans and creates collections, seeds real 512-dimensional
  vectors, creates both cosine indexes, waits for queryability, and starts
  HTTP on an ephemeral local port.
- One `after` hook removes configured collections/indexes, stops the server,
  and closes the shared client, including after setup or assertion failures.
- `search.test.js` contains hooks and endpoint cases.
- `helpers.js` contains shared fixtures, setup/teardown, index waiting, and
  HTTP requests, reusing `src/api/app.js` and `VECTOR_INDEX` from
  `src/db/vector-index.js`. `resources.js` contains collection cleanup.
- `matchers.js` registers native `node:test` custom assertions:
  `t.assert.searchResult(response, expected)` and
  `t.assert.httpError(response, status, message)`. No extra matcher library.
- Each case has `//1. Preparation`, `//2. Execution`, `//3. Assertion`.
  Keep expected values in preparation and assertions concise.
- Exercise news, books, the news alias, and invalid text. Check HTTP status,
  exact projected fields, result count, and score bounds. Identical text
  should score in (0.99, 1]; internal IDs/vectors must not leak.

## Timing and Validation

- Live runs have taken 30-40 seconds; HTTP checks take milliseconds. Index
  creation/model loading/setup dominate. Indexes are built once per suite,
  not per endpoint case. Measure phases before claiming an exact breakdown.
- Wait up to 180 seconds for queryability; report failed index builds explicitly.
- Atlas needs capacity for two additional indexes and may release deleted-index
  quota asynchronously. Never skip quota failures or call them successful tests.
  See [Atlas indexes](../mongodb-vector-data/SKILL.md).
- Run relevant syntax checks and `npm test` for test implementation changes.
  Confirm cleanup, not just responses. Documentation-only changes need no
  Atlas execution.

See [README](../../../README.md) for commands and required Atlas permissions.
