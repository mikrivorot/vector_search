# How Vector Search Compares Vectors

An embedding model turns text into a vector: an array of numbers that represents aspects of its meaning. This project creates 512-number vectors for stored descriptions and search queries using the same pretrained model. See [Text Embeddings](text-embeddings.md).

MongoDB compares the query vector with the vectors stored in `description_vector`. The index uses cosine similarity, which compares the direction of vectors; a higher score means a closer match. Results are ranked by similarity, not by whether the stored text contains the query's exact words.

MongoDB uses ANN (Approximate Nearest Neighbor) search to find likely close matches efficiently. In this project's query, `numCandidates: 100` controls the candidate pool and `limit: 5` requests up to five results. A later `$match` removes results with a score at or below `0.4`, so fewer than five may be returned.

cosine similarity: 
