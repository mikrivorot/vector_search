# Product review vector search — notes

One API compares MongoDB Atlas Local and Cassandra 5 using the same Amazon reviews.

## Data

The 30-row test set is included. To download the full
[Kaggle dataset](https://www.kaggle.com/datasets/datafiniti/consumer-reviews-of-amazon-products)
(CC BY-NC-SA 4.0), run this when `data/full/products.csv` does not already exist:

```sh
mkdir -p data/full
curl -fL 'https://www.kaggle.com/api/v1/datasets/download/datafiniti/consumer-reviews-of-amazon-products?fileName=1429_1.csv' -o data/full/reviews.zip
unzip -n data/full/reviews.zip -d data/full
mv -n data/full/1429_1.csv data/full/products.csv
```

`data/full/` is not committed.

## Start

```sh
npm install
cp .env.example .env                 # skip if you already have .env
docker compose up -d --wait          # MongoDB :27018, Cassandra :9043, DbGate :3002
npm run migrate:mongodb              # MongoDB collection + index
npm run migrate:cassandra            # Cassandra keyspace, table + index
npm run load:mongodb                 # full MongoDB dataset
npm run load:cassandra              # full Cassandra dataset
npm start                            # API :3000; docs at /api-docs
```

Use `load:mongodb:test` and `load:cassandra:test` instead for 30 rows. Index builds
are asynchronous; MongoDB search works once its index is queryable. Loaders insert
duplicates if rerun. **`npm run clean:mongodb` and `npm run clean:cassandra` immediately
delete data**; MongoDB cleanup also removes its index.

Compose uses new volumes, separate from the original projects. `docker compose down`
keeps them; **`docker compose down -v` deletes them**. Starting Compose can recreate
existing services in this Compose project. Its project name stays `mongodb-vector`
after moving to the workspace root, so the existing combined volumes are reused.
DbGate is pinned to an image digest; update it deliberately.
`.env.example` targets local Docker;
to use real Atlas later, remove `MONGO_URI` and configure the Atlas credentials.

## Test

```sh
npm test                             # e2e: running local Compose services required
npm run lint
npm run review                       # offline SonarJS static analysis
npm run format:check

for db in mongodb cassandra; do
  curl -s -X POST "localhost:3000/search/$db" -H "Content-Type: application/json" \
    -d '{"text":"great tablet for kids"}'
  echo
done
```

GitHub Actions runs offline static analysis, ESLint, and the e2e suite for every
pull request update. Pushes to `main` run ESLint and the e2e suite without the
review. See [the CI guide](docs/ci.md) for how the workflow runs.

Both endpoints return up to three reviews or a no-match message. Try
`"recipe for chocolate cake"` for an off-topic query, or `{}` for a 400 response.
`POST /search` remains a MongoDB alias.

E2e tests load the 30-row dataset, make real requests and clean up: MongoDB drops
`test.reviews_e2e` (including any existing data there); Cassandra creates and drops
a unique temporary keyspace. Do not run MongoDB suites concurrently. Verify
`E2E_MONGO_URI` and Cassandra host settings before testing: they can target remote databases.

## Models and parameters

Both embed review title + text locally with [Transformers.js](https://huggingface.co/docs/transformers.js);
models download once from Hugging Face.

| Backend   | Model                                                              | Vector / index                  | Search                                       |
| --------- | ------------------------------------------------------------------ | ------------------------------- | -------------------------------------------- |
| MongoDB   | [bge-base-en-v1.5](https://huggingface.co/BAAI/bge-base-en-v1.5)   | 768, cosine; 100 ANN candidates | query prefix; limit 3; `MIN_SIMILARITY=0.77` |
| Cassandra | [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) | 384, cosine SAI                 | limit 3; `CASSANDRA_MIN_SIMILARITY=0.70`     |

Dimensions match model outputs; cosine compares normalized embeddings. The prefix
is used by bge for retrieval queries. Candidate pool and thresholds are practical
choices for these examples, not universal settings. Cassandra's SAI vector index is
graph-based; its CQL exposes the similarity metric, not an HNSW selector. The local
single-node keyspace uses SimpleStrategy and replication factor 1.

## Why these databases

- **Atlas**: managed search alongside documents; useful for semantic catalog search,
  recommendations and RAG. Here we use [Atlas Local](https://www.mongodb.com/docs/atlas/cli/current/atlas-cli-deploy-docker/).
- **Cassandra**: distributed, write-oriented data with SAI vectors alongside records;
  useful for event/IoT workloads and recommendation data across data centers.

An exploratory offline exact search over a sample of reviews and queries found
MiniLM faster to embed, while bge returned more relevant complaint matches in those
examples. Models and databases differ: this is **not a database-only benchmark**.

test

Backend-specific code, scripts, migrations and e2e tests are grouped in `mongodb/`
and `cassandra/` folders; the API, configuration and review input are shared.

## Links

[MongoDB Vector Search](https://www.mongodb.com/docs/atlas/atlas-vector-search/vector-search-overview/) ·
[Cassandra vector search](https://cassandra.apache.org/doc/latest/cassandra/vector-search/overview.html) ·
[Cassandra SAI](https://cassandra.apache.org/doc/latest/cassandra/developing/cql/indexing/sai/sai-overview.html) ·
[More MongoDB notes](docs/)
