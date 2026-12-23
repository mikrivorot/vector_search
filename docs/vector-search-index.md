# MongoDB Vector Search Index

Each review has a 768-number vector in its `embedding` field. The index finds the
vectors closest to the query vector. This is search by meaning, not by exact words.

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    }
  ]
}
```

Create it with:

```sh
npm run migrate:mongodb
```

- This creates the collection, if needed, and the index `reviews_embedding_index`.
- An existing index is skipped, not updated.
- MongoDB builds the index in the background. Search works once it is ready.

Queries use `$vectorSearch` with a vector from the same model. See
[Text Embeddings](text-embeddings.md).

## How It Differs from a Regular Index

| Index         | Use it for                                                 |
| ------------- | ---------------------------------------------------------- |
| Regular       | Exact filters and sorting, such as by `category` or `date` |
| Vector Search | Finding similar vectors                                    |

One cannot replace the other. A collection can have both.

![Atlas Vector Search index in the READY state](image.png)

For requirements, see [MongoDB vs. Atlas](mongodb-vs-atlas.md).
