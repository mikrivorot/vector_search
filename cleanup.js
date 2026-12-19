const { connectToMongoDB, closeMongoDBConnection, getMongoConfig } = require("./util");

const INDEX_NAME = "description_vector_index";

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
  const indexes = await collection.listSearchIndexes(INDEX_NAME).toArray();
  const count = await collection.countDocuments();
  console.log(`${count} documents; ${INDEX_NAME}: ${indexes[0]?.status || "absent"}`);
  if (!confirmed) return;

  if (indexes.length > 0 && indexes[0].status !== "DELETING") {
    await collection.dropSearchIndex(INDEX_NAME);
    console.log(`Requested deletion of ${INDEX_NAME}. Atlas releases index quota asynchronously.`);
  }
  const { deletedCount } = await collection.deleteMany({});
  console.log(`Deleted ${deletedCount} documents from ${config.database}.${config.collection}.`);
}

async function main(args = process.argv.slice(2)) {
  const datasets = args.filter((arg) => arg !== "--yes");
  if (datasets.length > 1 || datasets.some((arg) => arg !== "news" && arg !== "books")) {
    throw new Error("Usage: node cleanup.js [news|books] [--yes]");
  }
  const confirmed = args.includes("--yes");
  if (!confirmed) {
    console.log(
      "Preview only. Pass --yes to delete ALL documents and the vector search index in the selected collections.",
    );
  }
  try {
    for (const dataset of datasets.length ? datasets : ["news", "books"]) {
      await cleanDataset(dataset, confirmed);
    }
  } finally {
    await closeMongoDBConnection();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("Cleanup failed:", error);
    process.exitCode = 1;
  });
}

module.exports = main;
