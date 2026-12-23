---
name: vector-search-integration
description: Maintain MongoDB and Cassandra e2e tests and their cleanup boundaries.
---

# E2E constraints

- Use e2e tests only; do not add unit tests, unit-test scripts, or unit-test CI steps.
- Run `npm run test:e2e` against Docker Atlas Local using `data/test/products.csv`.
  Tests load data, build the index, wait for queryability and make real HTTP requests.
- Use only database `test` and collection `reviews_e2e`; preserve all other data.
  Clean up the test collection on success and failure; never run suites concurrently
  against the same collection. Treat `E2E_MONGO_URI` as a potentially remote target.
- Cassandra tests migrate, load, and drop only a newly generated e2e keyspace.
  Treat configured Cassandra hosts as potentially remote targets.
- Name every test file `*-e2e.test.js`; keep the suffix in filenames, not test names.
- Cover result shape, matching, filtering and invalid input; run `npm run lint` and
  `npm run format:check`.
