// bge-base-en-v1.5: free, local English embedding model (downloaded once from Hugging Face, then cached).
const MODEL = "Xenova/bge-base-en-v1.5";
const DIMENSIONS = 768;
// bge recommends this instruction for short search queries only; stored documents are embedded as-is.
const QUERY_PREFIX = "Represent this sentence for searching relevant passages: ";

let extractorPromise;

function getExtractor() {
  if (!extractorPromise) {
    extractorPromise = import("@huggingface/transformers")
      .then(({ pipeline }) => pipeline("feature-extraction", MODEL, { dtype: "fp32" }))
      .catch((error) => {
        extractorPromise = undefined;
        throw error;
      });
  }
  return extractorPromise;
}

async function embed(text) {
  const extractor = await getExtractor();
  // bge uses the [CLS] token embedding, L2-normalized.
  const output = await extractor(text, { pooling: "cls", normalize: true });
  try {
    return Array.from(output.data);
  } finally {
    output.dispose?.();
  }
}

// For stored documents (review title + text).
const vectorizeText = (text) => embed(text);

// For user search queries.
const vectorizeQuery = (text) => embed(QUERY_PREFIX + text);

module.exports = { vectorizeText, vectorizeQuery, MODEL, DIMENSIONS };
