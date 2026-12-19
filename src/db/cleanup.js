const { getMongoConfig } = require("../config");
const { connectToMongoDB } = require("./mongo");
const { INDEX_NAME, findVectorIndex } = require("./vector-index");

async function cleanDataset(dataset, confirmed) {
  const config = getMongoConfig(dataset);
  if (!config.database || !config.collection) {
    throw new Error(`Database and collection must be configured for ${dataset}`);
  }
  console.log(
    `${confirmed ? "Cleaning" : "Previewing"} ${dataset}: ${config.host}/${config.database}.${config.collection}`,
  );

  const db = await connectToMongoDB(dataset);
  const exists = await db.listCollections({ name: config.collection }, { nameOnly: true }).hasNext();
  if (!exists) {
    console.log("Collection does not exist; nothing to clean.");
    return;
  }
  const collection = db.collection(config.collection);
  const index = await findVectorIndex(collection);
  const count = await collection.countDocuments();
  console.log(`${count} documents; ${INDEX_NAME}: ${index?.status || "absent"}`);
  if (!confirmed) return;

  if (index && index.status !== "DELETING") {
    await collection.dropSearchIndex(INDEX_NAME);
    console.log(`Requested deletion of ${INDEX_NAME}. Atlas releases index quota asynchronously.`);
  }
  const { deletedCount } = await collection.deleteMany({});
  console.log(`Deleted ${deletedCount} documents from ${config.database}.${config.collection}.`);
}

module.exports = { cleanDataset };
