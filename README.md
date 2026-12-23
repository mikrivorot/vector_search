# Product review vector search — notes

One API compares MongoDB Atlas Local and Cassandra 5 using the same Amazon reviews.

Each database has its own `mongodb/` or `cassandra/` folders for code, scripts,
migrations and e2e tests. The API, configuration and reviews are shared.

## Run locally

| Setup                                                  | When to use it                          | API runs         | Databases run |
| ------------------------------------------------------ | --------------------------------------- | ---------------- | ------------- |
| [1. Everyday use](docs/local-app.md) — **start here**  | Develop and try the app                 | On your computer | In Docker     |
| [2. Test the Docker image](docs/local-docker-image.md) | Optional: check the image before deploy | In Docker        | In Docker     |

The setups have separate databases. Both include steps to load 30 sample reviews.

## Guides

- [Tests and checks](docs/testing.md)
- [How GitHub runs CI](docs/ci.md)
- [Scaleway demo deployment](docs/scaleway-demo.md), including
  [local Terraform checks](docs/scaleway-demo.md#check-terraform)
- [Models, parameters, and databases](docs/models.md)

## Background notes

- [Vector search](docs/vector-search.md)
- [Text embeddings](docs/text-embeddings.md)
- [Vector search index](docs/vector-search-index.md)
- [MongoDB vs Atlas](docs/mongodb-vs-atlas.md)
- [Local MongoDB commands](docs/local-mongodb-commands.md)
- [Search quality roadmap](docs/search-quality-roadmap.md)

## Links

[MongoDB Vector Search](https://www.mongodb.com/docs/atlas/atlas-vector-search/vector-search-overview/) ·
[Cassandra vector search](https://cassandra.apache.org/doc/latest/cassandra/vector-search/overview.html) ·
[Cassandra SAI](https://cassandra.apache.org/doc/latest/cassandra/developing/cql/indexing/sai/sai-overview.html)
