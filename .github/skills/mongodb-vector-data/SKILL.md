---
name: mongodb-vector-data
description: Load news/books data, create or troubleshoot MongoDB Atlas vector-search indexes and quota, or perform scoped runtime cleanup in this repository.
---

# Loaders, Atlas Indexes, and Cleanup

Read the current loaders, migrations, and cleanup implementation before editing.
Use the repository's shared connection and per-dataset collection configuration;
see [runtime configuration](../mongodb-vector-search/SKILL.md).

## Loading Data

- `scripts/load-news.js`: `npm run load-news`.
- `scripts/load-books.js`: `npm run load-books`.
- Both use `src/loaders/load-dataset.js` with a data source from `src/loaders/`;
  stored fields come from `toDocument` in `src/datasets.js`.
- Source data lives in ignored `data/newsData.json` and `data/books-summary.csv`.
- Loaders insert documents every run; duplicates are possible. Do not silently
  replace insertion with upsert/deduplication.
- Await CSV iteration so book embedding/insertion failures reach error handling.
- Report failures, set a failing exit code, and close connections in cleanup.

## Index Migrations

- News: `migrations/001-create-news-vector-search-index.js`.
- Books: `migrations/002-create-books-vector-search-index.js`.
- Both call `ensureVectorIndex` from `src/db/vector-index.js`, which holds the
  single index name and definition shared with cleanup and tests.
- Commands: `npm run create-news-vector-index` and
  `npm run create-books-vector-index`.
- Each collection uses `description_vector_index`, type `vectorSearch`, on
  `description_vector`, with 512 dimensions and cosine similarity.
  A regular MongoDB index is not a substitute.
- Existing named indexes are skipped, not updated.
- Creation/deletion are asynchronous. Wait for queryability before searching
  and allow time for deleted indexes to release quota.
- Maximum FTS-index errors concern the cluster tier's search-index count,
  not document/vector counts. Integration tests need two additional indexes.
  Do not delete runtime indexes just to make tests pass.

## Runtime Cleanup

- `scripts/cleanup.js` (logic in `src/db/cleanup.js`); `npm run clean` previews only.
- `npm run clean -- --yes` deletes all documents and the named vector index
  in both configured runtime collections. `clean-news`/`clean-books` limit scope.
- Preserve collection containers, databases, unrelated collections, and other
  indexes. Stop server/loaders before destructive cleanup.
- Never invoke confirmed runtime cleanup merely to validate a code change.
- Integration cleanup differs: it removes the configured collections in
  `test`; see [integration tests](../mongodb-vector-integration/SKILL.md).

Keep scripts, imports, and [README](../../../README.md) consistent. Verify
changes with relevant syntax checks and integration tests, without modifying
unrelated runtime data.
