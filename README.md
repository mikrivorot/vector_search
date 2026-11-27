# MongoDB Vector Search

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

Then, in another terminal, send a search request:

```sh
curl -sS -X POST http://localhost:3000/search \
	-H "Content-Type: application/json" \
	-d '{"text":"news about the weather"}'
```

