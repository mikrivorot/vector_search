const {
  closeMongoDBConnection,
  connectToMongoDB,
  MONGO_COLLECTION,
} = require("../util");

const INDEX_NAME = "description_vector_index";

async function createVectorSearchIndex() {
  try {
    const db = await connectToMongoDB();
    const collection = db.collection(MONGO_COLLECTION);
    const existingIndexes = await collection.listSearchIndexes(INDEX_NAME).toArray();

    if (existingIndexes.length > 0) {
      console.log(`Search index already exists: ${INDEX_NAME}`);
      return;
    }

    await collection.createSearchIndex({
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
    });

    console.log(`Created vector search index: ${INDEX_NAME}`);
  } catch (error) {
    console.error("Error creating vector search index:", error);
    process.exitCode = 1;
  } finally {
    await closeMongoDBConnection();
  }
}

createVectorSearchIndex();