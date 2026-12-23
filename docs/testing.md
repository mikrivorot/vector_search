# Tests and checks

```sh
npm test                             # e2e: running local databases required
npm run lint
npm run review                       # offline SonarJS static analysis
npm run format:check
```

Before the e2e tests:

- Start the databases: `docker compose up -d --wait`. See
  [local setup 1](local-app.md).
- Install `zip`, `unzip` and `curl`.
- **Check `E2E_MONGO_URI` and the Cassandra host.** They can point to a remote
  database.

The tests load 30 reviews, send real requests and clean up. They do not download
the Kaggle CSV.

- **MongoDB:** uses and then drops `test.reviews_e2e`, including any data already
  there. Do not run two MongoDB test runs at once.
- **Cassandra:** creates and drops a temporary keyspace.

GitHub runs the same checks, except `format:check`. See [the CI guide](ci.md).
