const { getMongoConfig } = require("../../config");
const { connectToMongoDB, describeTarget } = require("./mongo");
const { INDEX_NAME, findVectorIndex } = require("./vector-index");

async function cleanCollection() {
  const config = getMongoConfig();
  if (!config.database || !config.collection) {
    throw new Error("MONGO_DB and REVIEWS_MONGO_COLLECTION must be configured");
  }
  console.log(`Cleaning ${describeTarget(config)}/${config.database}.${config.collection}`);

  const db = await connectToMongoDB();
  const exists = await db.listCollections({ name: config.collection }, { nameOnly: true }).hasNext();
  if (!exists) {
    console.log("Collection does not exist; nothing to clean.");
    return;
  }
  const collection = db.collection(config.collection);
  const index = await findVectorIndex(collection);
  const count = await collection.countDocuments();
  console.log(`${count} documents; ${INDEX_NAME}: ${index?.status || "absent"}`);
  if (index && index.status !== "DELETING") {
    await collection.dropSearchIndex(INDEX_NAME);
    console.log(`Requested deletion of ${INDEX_NAME}. Atlas releases index quota asynchronously.`);
  }
  const { deletedCount } = await collection.deleteMany({});
  console.log(`Deleted ${deletedCount} documents from ${config.database}.${config.collection}.`);
}

module.exports = { cleanCollection };
