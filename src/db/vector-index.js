const INDEX_NAME = "description_vector_index";

const VECTOR_INDEX = {
  name: INDEX_NAME,
  type: "vectorSearch",
  definition: {
    fields: [
      {
        type: "vector",
        path: "description_vector",
        numDimensions: 512,
        similarity: "cosine",
      },
    ],
  },
};

async function findVectorIndex(collection) {
  const [index] = await collection.listSearchIndexes(INDEX_NAME).toArray();
  return index;
}

async function ensureVectorIndex(collection) {
  if (await findVectorIndex(collection)) {
    console.log(`Search index already exists: ${INDEX_NAME}`);
    return;
  }
  await collection.createSearchIndex(VECTOR_INDEX);
  console.log(`Created vector search index: ${INDEX_NAME}`);
}

module.exports = { INDEX_NAME, VECTOR_INDEX, findVectorIndex, ensureVectorIndex };
