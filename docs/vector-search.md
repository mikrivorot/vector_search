# How Vector Search Compares Vectors

A model turns each review and each query into a vector: a list of numbers that
represents its meaning. See [Text Embeddings](text-embeddings.md).

MongoDB then finds the reviews closest to the query. It compares meaning, not exact
words.

**Cosine similarity** compares the direction of two vectors:

```text
cosine(A, B) = (A · B) / (|A| × |B|)
```

1 means the same direction, 0 means unrelated. MongoDB converts it to a score from
0 to 1: `(1 + cosine) / 2`. Higher is closer.

The search is approximate (ANN): fast, but it can miss a close match. This project
uses:

- `numCandidates: 100`: how many close vectors to consider.
- `limit: 3`: return up to three results.
- Minimum score `0.77`: drop weaker matches, so you may get fewer than three.
