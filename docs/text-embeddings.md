# Text Embeddings

An embedding turns text into numbers that represent its meaning. Similar texts get
similar numbers.

The MongoDB search uses the pretrained
[bge-base-en-v1.5](https://huggingface.co/BAAI/bge-base-en-v1.5) model. It runs
locally with [Transformers.js](https://huggingface.co/docs/transformers.js) and
returns 768 numbers per text. Cassandra uses another model: see
[Models](models.md).

The code is in [encoder.js](../src/mongodb/embeddings/encoder.js):

- `vectorizeText(text)` is for stored reviews. The loader passes
  `"<title>. <text>"`.
- `vectorizeQuery(text)` is for search queries. It adds the prefix bge recommends.

The model loads on the first call and is then reused. Always use the same model for
reviews and queries. Otherwise the vectors cannot be compared.

## Long Text

One vector for a long document mixes its topics. Models also have a text limit. So
split long text into chunks:

1. Split by paragraph or section. A small overlap helps keep context.
2. Store each chunk with its vector, document ID and metadata.
3. Search the chunks, then group the results by document ID.

This project stores one vector per review and does not split text.
