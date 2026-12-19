# Text Embeddings

An embedding converts text into a numeric vector that represents aspects of its meaning. This project uses the pretrained Universal Sentence Encoder through `@tensorflow-models/universal-sentence-encoder`.

In `src/embeddings/encoder.js`, `vectorizeText(text)` loads the model on the first call, reuses it afterward, and returns the first embedding produced for the input. The project's Vector Search index expects 512 numbers per embedding. You do not need to train the model, but use the same model for stored text and search queries so their vectors are comparable.

You can embed many kinds of text, including titles, summaries, and long-form content. The loader currently embeds each news record's `short_description` from the [news category dataset](https://www.kaggle.com/datasets/rmisra/news-category-dataset/data).

## Long Text

For long text, split it into smaller, meaningful chunks and embed each chunk separately. One vector for an entire document can blur distinct topics, and embedding models have limits on how much text they can process at once.

A practical approach is to split by paragraphs or sections, optionally with a small overlap so context is not lost at chunk boundaries. Store each chunk's text and vector alongside its document ID and useful metadata such as its title, category, and chunk position. At search time, vectorize the query and retrieve the closest chunks; use their document IDs to group results by source document.

The current loader stores one vector per short description, so it does not yet need chunking. If you change it to embed long-form text, add chunking and store a vector for each chunk.
