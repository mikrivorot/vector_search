# Models, parameters, and databases

## Models and parameters

Both models run locally with [Transformers.js](https://huggingface.co/docs/transformers.js).
They turn each review's title and text into a vector. They are downloaded once from
Hugging Face.

| Backend   | Model                                                              | Vector / index                  | Search                                       |
| --------- | ------------------------------------------------------------------ | ------------------------------- | -------------------------------------------- |
| MongoDB   | [bge-base-en-v1.5](https://huggingface.co/BAAI/bge-base-en-v1.5)   | 768, cosine; 100 ANN candidates | query prefix; limit 3; `MIN_SIMILARITY=0.77` |
| Cassandra | [all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) | 384, cosine SAI                 | limit 3; `CASSANDRA_MIN_SIMILARITY=0.70`     |

- The index size must match the model: 768 or 384 numbers.
- Cosine compares the direction of two vectors.
- bge expects a short prefix before each search query.
- The candidate count and score limits suit these examples. They are not universal.
- Cassandra's vector index (SAI) is graph-based. You choose only the similarity
  metric.
- Local Cassandra has one node and keeps one copy of the data.

## Why these databases

- **Atlas**: managed search next to your documents. Good for catalog search,
  recommendations and RAG. Here we use
  [Atlas Local](https://www.mongodb.com/docs/atlas/cli/current/atlas-cli-deploy-docker/).
- **Cassandra**: distributed and built for many writes. Good for events, IoT and
  recommendations across data centers.

In a small offline test, MiniLM was faster, and bge found more relevant complaints.
The models differ too, so this is **not a benchmark of the databases**.
