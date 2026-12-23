const { createSetupHandlers } = require("./setup-handlers");
const { withKaggleReviews } = require("../dataset-download");
const { getCollection } = require("../mongodb/db/mongo");
const { ensureVectorIndex, findVectorIndex } = require("../mongodb/db/vector-index");
const { loadReviews: loadMongoReviews } = require("../mongodb/loaders/load-reviews");
const { connectToCassandra, getTableName } = require("../cassandra/db");
const { loadReviews: loadCassandraReviews } = require("../cassandra/loader");

async function loadMongo(progress) {
  const collection = await getCollection();
  await withKaggleReviews(async (rows) => {
    if (!(await loadMongoReviews(rows))) throw new Error("No reviews were loaded");
  }, progress);
  progress("indexing");
  await ensureVectorIndex(collection);
  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    if ((await findVectorIndex(collection))?.queryable) return;
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  throw new Error("MongoDB vector index did not become queryable within 10 minutes");
}

const backends = {
  mongodb: {
    hasReviews: async () => Boolean(await (await getCollection()).findOne({}, { projection: { _id: 1 } })),
    load: loadMongo,
  },
  cassandra: {
    hasReviews: async () => {
      const client = await connectToCassandra();
      const result = await client.execute(`SELECT id FROM ${getTableName()} LIMIT 1`);
      return result.rowLength > 0;
    },
    load: (progress) => withKaggleReviews(loadCassandraReviews, progress),
  },
};

module.exports = createSetupHandlers({
  enabled: () => process.env.ENABLE_DATASET_SETUP === "true",
  backends,
});
