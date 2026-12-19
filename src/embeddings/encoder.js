const nodeUtil = require("node:util");
// tfjs-node 4.22 expects this utility, which Node 24 removed.
nodeUtil.isNullOrUndefined ??= (value) => value === null || value === undefined;
require("@tensorflow/tfjs-node");
const us_encoder = require("@tensorflow-models/universal-sentence-encoder");

let tensorModelPromise;

async function vectorizeText(text) {
  if (!tensorModelPromise) {
    // Load the TensorFlow Universal Sentence Encoder model if not already loaded.
    tensorModelPromise = us_encoder.load().catch((error) => {
      tensorModelPromise = undefined;
      throw error;
    });
  }
  const model = await tensorModelPromise;
  // The encoder returns one 512-dimensional embedding for this text input.
  const embeddingsRequest = await model.embed(text);
  try {
    return embeddingsRequest.arraySync()[0];
  } finally {
    embeddingsRequest.dispose();
  }
}

module.exports = { vectorizeText };
