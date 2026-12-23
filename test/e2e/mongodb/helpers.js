const assert = require("node:assert/strict");
const path = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");

// E2E tests run against the local Atlas container from docker-compose.yml, never against real Atlas.
// Set before src/config.js loads .env; dotenv does not override variables that are already set.
Object.assign(process.env, {
  MONGO_URI: process.env.E2E_MONGO_URI || "mongodb://localhost:27018/?directConnection=true",
  MONGO_DB: "test",
  REVIEWS_MONGO_COLLECTION: "reviews_e2e",
});

const ROOT = path.join(__dirname, "../../..");
const TEST_CSV = path.join(ROOT, "data/test/products.csv");

const app = require("../../../src/api/app");
const { getMongoConfig } = require("../../../src/config");
const { connectToMongoDB, ensureCollection, closeMongoDBConnection } = require("../../../src/mongodb/db/mongo");
const { INDEX_NAME, ensureVectorIndex } = require("../../../src/mongodb/db/vector-index");
const { loadReviews } = require("../../../src/mongodb/loaders/load-reviews");
const { readReviews } = require("../../../src/reviews-source");
const { cleanupCollections } = require("./resources");
const { runNode } = require("../run-node");

async function waitForIndex(collection, signal) {
  const deadline = Date.now() + 180000;
  while (Date.now() < deadline) {
    const [index] = await collection.listSearchIndexes(INDEX_NAME).toArray();
    if (index?.queryable) return;
    assert.notEqual(index?.status, "FAILED", `Index build failed: ${JSON.stringify(index?.statusDetail)}`);
    await delay(1000, undefined, { signal });
  }
  throw new Error(`Vector search index was not queryable within 180 seconds: ${collection.namespace}`);
}

/**
 * Full e2e fixture: load data/test/products.csv with the real loader, build the vector index,
 * wait until it is queryable, and serve the real app on an ephemeral port.
 */
function createSearchFixture({ preload = true } = {}) {
  let database;
  let collection;
  let server;
  let url;
  const names = [getMongoConfig().collection];

  async function setup(signal) {
    database = await connectToMongoDB();
    assert.equal(database.databaseName, "test");
    await cleanupCollections(database, names);

    collection = await ensureCollection();
    if (preload) {
      // Load first, then index: the initial index build includes every loaded document.
      await loadReviews(readReviews(TEST_CSV));
      await ensureVectorIndex(collection);
      await waitForIndex(collection, signal);
    }

    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    url = `http://127.0.0.1:${server.address().port}`;
  }

  async function countDocuments() {
    return collection.countDocuments();
  }

  async function cleanData(signal) {
    assert.equal(database.databaseName, "test");
    assert.equal(collection.collectionName, "reviews_e2e");
    return runNode("scripts/mongodb/cleanup.js", process.env, signal);
  }

  async function cleanup() {
    try {
      const tasks = [];
      if (database) {
        tasks.push(
          (async () => {
            await cleanupCollections(database, names);
            console.log("Cleanup verified: no configured test collections or indexes remain.");
          })(),
        );
      }
      if (server)
        tasks.push(new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))));
      const results = await Promise.allSettled(tasks);
      const failures = results.filter((result) => result.status === "rejected");
      if (failures.length)
        throw new AggregateError(
          failures.map((result) => result.reason),
          "E2E test cleanup failed",
        );
    } finally {
      await closeMongoDBConnection();
    }
  }

  async function post(route, body, signal) {
    return fetch(url + route, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  }

  async function get(route, signal) {
    return fetch(url + route, { signal });
  }

  return { setup, cleanup, get, post, countDocuments, cleanData };
}

module.exports = { createSearchFixture, TEST_CSV };
