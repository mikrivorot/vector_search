# Roadmap to Better Search

For a collection with thousands of text records, improve search in this order:

1. **Prepare the corpus.** Deduplicate text records and embed useful text, such as a title plus summary. Split long text into meaningful chunks and keep each chunk's text ID and metadata.
2. **Create a relevance test set.** Write representative search queries and mark which text records are relevant. Keep some queries aside for final evaluation.
3. **Set a pretrained baseline.** Use the same embedding model for stored text and queries. Store one vector per record or chunk, with its source text and metadata.
4. **Build the vector index.** Match its dimensions and similarity metric to the embedding model. Add filter fields such as category or date if searches need them.
5. **Tune retrieval.** Set `limit` to the desired result count and start with `numCandidates` around 20 times that limit. Tune the score threshold against the relevance test set; group chunk results by source document and remove duplicates.
6. **Measure and iterate.** Track precision@5 or nDCG@5 on held-out queries. Improve the text, chunks, filters, and retrieval settings before fine-tuning.
7. **Fine-tune only if needed.** If the pretrained model still misses relevant text, train an embedding model on query/text relevance pairs, including hard negatives. Re-embed the whole corpus with the resulting model and use that same model for queries.

Changing the embedding model requires regenerating every stored vector and ensuring the index dimension and similarity settings match. See [Text Embeddings](text-embeddings.md) and [Vector Search Index](vector-search-index.md).
