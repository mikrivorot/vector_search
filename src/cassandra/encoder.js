// all-MiniLM-L6-v2: free, local sentence-embedding model (downloaded once from Hugging Face, then cached).
const MODEL = "Xenova/all-MiniLM-L6-v2";
const DIMENSIONS = 384;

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

async function vectorizeText(text) {
  const extractor = await getExtractor();
  // Mean pooling + L2 normalization is how this model produces sentence embeddings.
  const output = await extractor(text, { pooling: "mean", normalize: true });
  try {
    return Array.from(output.data);
  } finally {
    output.dispose?.();
  }
}

module.exports = { vectorizeText, MODEL, DIMENSIONS };
