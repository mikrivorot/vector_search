# MongoDB Vector Search

One Node.js project loads and searches both news and books. Both datasets use
512-dimensional Universal Sentence Encoder embeddings and cosine Vector Search.

Repository-specific assistant skills:

- [Runtime and search API](.github/skills/mongodb-vector-search/SKILL.md)
- [Loaders, indexes, and cleanup](.github/skills/mongodb-vector-data/SKILL.md)
- [Search integration tests](.github/skills/mongodb-vector-integration/SKILL.md)

## Setup and Data

Use Node 24, run `npm install`, and configure `.env` using `.env.example`.
`MONGO_DB` selects the shared database, `myvectordb`. `NEWS_MONGO_COLLECTION` selects
the news collection, `vectorized_data`, and `BOOKS_MONGO_COLLECTION` selects
the book collection, `books_vector`. Both collections share one MongoDB client
and the same `MONGO_HOST`, `MONGO_USER`, `MONGO_PASS`, and `MONGO_DB` settings.
Atlas SRV connections resolve ports automatically; `MONGO_PORT` is not used.

Keep the source files at `data/newsData.json` and `data/books-summary.csv`.
Data and credentials are ignored by Git.

```sh
npm run load-news
npm run load-books
npm run create-news-vector-index
npm run create-books-vector-index
```

Loaders insert new documents on every run; they do not deduplicate existing data.
Both migrations create `description_vector_index` in their respective collections.
Existing indexes are skipped. Wait for Atlas to report **READY** before searching.
All runtime commands enable system CA trust for TLS.

## Project Structure

```
src/
  config.js              .env loading and per-dataset MongoDB settings
  datasets.js            news/books: collection, embedded field, stored fields, search tuning
  run-script.js          shared error handling and connection close for CLI scripts
  db/                    MongoDB connection, vector index definition, runtime cleanup
  embeddings/encoder.js  Universal Sentence Encoder (vectorizeText)
  search/                $vectorSearch pipeline and search query
  api/                   Express app, search handler, OpenAPI spec
  loaders/               shared load loop and news/books data sources
scripts/                 entry points: server, load-news, load-books, cleanup
migrations/              vector search index creation
test/integration/        search API integration tests
```

Run search integration tests with `npm test` (requires Atlas access).

Lint with `npm run lint` (`npm run lint:fix` to auto-fix) and format with
`npm run format` (`npm run format:check` to verify only).

## Clean Up After Usage

Preview the configured collections, document counts, and vector indexes:

```sh
npm run clean
```

**Destructive:** the confirmed command deletes **all documents**, including any
manually inserted records, in the news and books collections configured in `.env`.
It also removes their `description_vector_index` search indexes. Databases, other
collections, and other indexes are left intact.

```sh
npm run clean -- --yes
# Or clean only one dataset:
npm run clean-news -- --yes
npm run clean-books -- --yes
```

Stop the server and loaders before cleanup to prevent concurrent inserts/searches.
Atlas index deletion is asynchronous; wait until the indexes disappear before
expecting quota to be available. You can then reload data and rerun the migrations.

- [Text Embeddings](docs/text-embeddings.md)
- [Roadmap to Better Search](docs/search-quality-roadmap.md)
- [How Vector Search Compares Vectors](docs/vector-search.md)
- [Vector Search Index](docs/vector-search-index.md)
- [MongoDB vs. Atlas](docs/mongodb-vs-atlas.md)
- [Local MongoDB Commands](docs/local-mongodb-commands.md)

## Test Search API

Start the server:

```sh
npm start
```

Open [Swagger UI](http://localhost:3000/api-docs/) and use **Try it out** to
send requests to all three search endpoints. The OpenAPI specification is
available at [OpenAPI JSON](http://localhost:3000/openapi.json).

Then, in another terminal, send a search request:

```sh
curl -sS -X POST http://localhost:3000/search/news \
	-H "Content-Type: application/json" \
	-d '{"text":"news about the weather"}'
```

Search books on the same server:

```sh
curl -sS -X POST http://localhost:3000/search/books \
	-H "Content-Type: application/json" \
	-d '{"text":"a story about robots"}'
```

`/search` remains an alias for `/search/news`. News results contain `link`,
`headline`, and `score`; book results contain `book_name`, `summaries`, and
`score`. The previous score thresholds and candidate counts are preserved.

## Integration Tests

```sh
npm run test:integration
```

These opt-in tests require `.env.integration`, copied from `.env` with
`MONGO_DB=test`. This ignored file contains the shared connection and the
`NEWS_MONGO_COLLECTION`/`BOOKS_MONGO_COLLECTION` names. To use another cluster,
change only the shared connection credentials in this file.

The tests refuse any database name other than `test`. An existing `test`
database is allowed. Before starting, they delete the two collections named
in `.env.integration`, including **all their documents and indexes**, without
requiring ownership markers. Other collections are left untouched.
They recreate the two configured collections in `test`,
seed a news document and a book document
with real 512-dimensional embeddings, build Vector Search indexes, and exercise
the HTTP endpoints on a temporary local port. They also check invalid input.
Cleanup removes the configured test search indexes and collections, and stops
the HTTP server, including on failures. Other collections in `test` and all of
`myvectordb` are left untouched. If no other collections exist, MongoDB removes
the empty test database automatically.

The Atlas user needs permission to create/drop test databases and manage search
indexes. Index creation can take several minutes; tests wait up to 180 seconds
for queryability. Atlas releases deleted-index quota asynchronously.
A forcibly terminated run may leave collections behind; the next run removes
the configured collections before seeding. Do not run these tests concurrently.
`npm test` and `npm run test:integration` run only the search integration suite.
The cluster must have capacity for two additional search indexes. If it reports
an index quota error, free test capacity or use a dedicated test cluster; the
tests never delete indexes outside the two configured test collections to make room.
