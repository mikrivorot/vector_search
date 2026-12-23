# Roadmap to Better Search

For thousands of texts, improve search in this order:

1. **Prepare the text.** Remove duplicates. Embed useful text, such as title plus
   summary. Split long text into chunks. Keep each chunk's text ID and metadata.
2. **Create a test set.** Write typical queries and mark the relevant texts. Keep
   some queries aside for the final check.
3. **Start with a pretrained model.** Use the same model for texts and queries.
   Store one vector per text or chunk.
4. **Build the vector index.** Match the model's dimensions and similarity metric.
   Add filter fields, such as category or date, if you need them.
5. **Tune the search.** Set `limit` to the number of results you want. Start with
   `numCandidates` at about 20 times `limit`. Tune the score limit on the test set.
   Group chunks by document and remove duplicates.
6. **Measure.** Track precision@5 or nDCG@5 on the queries you kept aside. Improve
   the text, chunks, filters and settings first.
7. **Fine-tune only if needed.** Train on pairs of queries and relevant texts.
   Include hard negatives: texts that look relevant but are not.

If you change the model, create all vectors again and check that the index still
matches. See [Text Embeddings](text-embeddings.md) and
[Vector Search Index](vector-search-index.md).
