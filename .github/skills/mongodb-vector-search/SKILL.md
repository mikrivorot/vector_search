---
name: mongodb-vector-search
description: Configure or troubleshoot this repository's shared MongoDB connection, Node/TensorFlow runtime, news/books HTTP search APIs, and Swagger documentation.
---

# Runtime and Search API

Read the current implementation before editing. Keep one Node.js/CommonJS
project and package manifest.

Layout: settings in `src/config.js`; per-dataset fields and search tuning
(candidates, score threshold, projection) in `src/datasets.js`; connection in
`src/db/mongo.js`; embeddings in `src/embeddings/encoder.js`; search pipeline in
`src/search/`; Express app in `src/api/`; `npm start` runs `scripts/server.js`.

## Shared Configuration

- One MongoClient and one database serve both collections. Cache the connection
  promise, reuse the client across HTTP requests, and close it on shutdown.
- Shared settings: `MONGO_HOST`, `MONGO_USER`, `MONGO_PASS`, `MONGO_DB`.
  Collection settings: `NEWS_MONGO_COLLECTION`, `BOOKS_MONGO_COLLECTION`.
- Runtime destinations: `myvectordb.vectorized_data` and
  `myvectordb.books_vector`. Do not restore `MONGO_COLLECTION` or book-specific
  connection/database settings.
- Atlas uses `mongodb+srv`; SRV records resolve ports. `MONGO_PORT` is retained
  in examples but unused.
- Keep credentials and source data ignored by Git. Never copy credentials
  into source, skills, logs, or documentation.

## Runtime and Embeddings

- Use Node 24 and package scripts with `NODE_USE_SYSTEM_CA=1` set before Node
  starts. Never disable certificate verification to solve TLS errors.
- Preserve the guarded `util.isNullOrUndefined` shim in `src/embeddings/encoder.js`
  before TensorFlow loads:
  tfjs-node 4.22 needs that utility, removed in Node 24.
- Universal Sentence Encoder produces 512-dimensional vectors. Reuse its
  loading promise and dispose tensors after reading their values.
- News embeds `short_description`; books embed `summaries`. Query and document
  vectors must use the same model.
- Report existing TensorFlow deprecations/audit findings without applying
  unrelated breaking forced dependency changes.

## HTTP and Swagger

- `npm start` runs one server, normally on port 3000.
- `POST /search/news` and `/search/books` accept non-blank string `text`.
  `/search` remains a news alias.
- News results: `link`, `headline`, `score`. Books: `book_name`, `summaries`,
  `score`. Exclude internal IDs and vectors.
- Preserve existing search behavior: news has 100 candidates and score > 0.4;
  books has 5 candidates and score > 0.1; both return at most 5 results.
- Swagger UI: `/api-docs/`. OpenAPI JSON: `/openapi.json`.
  Keep `src/api/openapi.js` consistent with routes.
- Connection refused means no reachable server is listening. Loaders and
  migrations do not start the API.
- For empty results, inspect destination, document/vector counts, and index
  queryability before guessing about wording. Pending indexes may yield no matches.

Keep callers, package scripts, example settings, OpenAPI, and README consistent.
Use relevant syntax checks and search integration tests for behavior changes.
Documentation-only changes do not require Atlas tests.

Related: [loaders and indexes](../mongodb-vector-data/SKILL.md),
[integration tests](../mongodb-vector-integration/SKILL.md),
[README](../../../README.md).
