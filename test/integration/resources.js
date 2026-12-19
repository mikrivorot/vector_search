const INDEX_NAME = "description_vector_index";

async function cleanupCollections(db, names) {
  if (db.databaseName !== "test") throw new Error("Refusing to clean a database other than test");
  for (const name of names) {
    if (!(await db.listCollections({ name }, { nameOnly: true }).hasNext())) continue;
    const collection = db.collection(name);
    const indexes = await collection.listSearchIndexes().toArray();
    for (const index of indexes) {
      if (index.status !== "DELETING") await collection.dropSearchIndex(index.name);
    }
    await collection.drop();
    if (await db.listCollections({ name: collection.collectionName }, { nameOnly: true }).hasNext()) {
      throw new Error(`Cleanup failed: test.${collection.collectionName} still exists`);
    }
  }
}

module.exports = { cleanupCollections, INDEX_NAME };
