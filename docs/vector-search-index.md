# MongoDB Vector Search Index

This project stores 512-dimensional Universal Sentence Encoder embeddings in each document's `description_vector` field. A Vector Search index helps MongoDB find documents with vectors most similar to a query vector, enabling semantic search rather than exact text matching.

The index definition used by this project is:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "description_vector",
      "numDimensions": 512,
      "similarity": "cosine"
    }
  ]
}
```

The index is created by the project migration:

```sh
npm run create-news-vector-index
npm run create-books-vector-index
```

Each command creates an index named `description_vector_index` in its dataset's collection. If an index with that name already exists, the migration skips it; it does not update an existing definition. Index creation is asynchronous and may take time before the index is ready for queries.

Queries use MongoDB's `$vectorSearch` aggregation stage and an embedding generated with the same model and dimensions as the stored vectors. See [Text Embeddings](text-embeddings.md) for how this project generates vectors.

## How It Differs from a Regular Index

A regular MongoDB index, created with `collection.createIndex()`, optimizes ordinary matching and sorting, such as filtering by `category` or sorting by `date`. It does not calculate cosine similarity and cannot replace a Vector Search index for nearest-neighbor queries. Conversely, a Vector Search index does not replace regular indexes for ordinary filters and sorts. A collection can use both kinds.

![Atlas Vector Search index in the READY state](../image.png)

For deployment requirements, see [MongoDB vs. Atlas](mongodb-vs-atlas.md).
