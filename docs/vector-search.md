# How Vector Search Compares Vectors

An embedding model turns text into a vector: an array of numbers that represents aspects of its meaning. This project creates 768-number vectors for stored descriptions and search queries using the same pretrained model. See [Text Embeddings](text-embeddings.md).

MongoDB compares the query vector with the vectors stored in `embedding`. The index uses cosine similarity, which compares the direction of vectors; a higher score means a closer match. Results are ranked by similarity, not by whether the stored text contains the query's exact words.

MongoDB uses ANN (Approximate Nearest Neighbor) search to find likely close matches efficiently. In this project's query, `numCandidates: 100` controls the candidate pool and `limit: 3` requests up to three results. A later `$match` keeps only results with a score of at least `0.77`, so fewer than three may be returned.

cosine similarity:
