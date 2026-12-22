# Text Embeddings

An embedding converts text into a numeric vector that represents aspects of its meaning. This project uses the pretrained [bge-base-en-v1.5](https://huggingface.co/BAAI/bge-base-en-v1.5) model, run locally through [Transformers.js](https://huggingface.co/docs/transformers.js) (`@huggingface/transformers`).

In `src/mongodb/embeddings/encoder.js`, `vectorizeText(text)` embeds stored documents and `vectorizeQuery(text)` embeds search queries with bge's recommended instruction prefix. The model loads on the first call and is reused afterward. The project's Vector Search index expects 768 numbers per embedding. You do not need to train the model, but use the same model for stored text and search queries so their vectors are comparable.

You can embed many kinds of text, including titles, summaries, and long-form content. The loader currently embeds each review's `"<title>. <text>"` from the [Datafiniti Amazon product reviews](https://www.kaggle.com/datasets/datafiniti/consumer-reviews-of-amazon-products) dataset.

## Long Text

For long text, split it into smaller, meaningful chunks and embed each chunk separately. One vector for an entire document can blur distinct topics, and embedding models have limits on how much text they can process at once.

A practical approach is to split by paragraphs or sections, optionally with a small overlap so context is not lost at chunk boundaries. Store each chunk's text and vector alongside its document ID and useful metadata such as its title, category, and chunk position. At search time, vectorize the query and retrieve the closest chunks; use their document IDs to group results by source document.

The current loader stores one vector per short description, so it does not yet need chunking. If you change it to embed long-form text, add chunking and store a vector for each chunk.
