const assert = require("node:assert/strict");
const path = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");

const { error } = require("dotenv").config({
  path: path.join(__dirname, "../../.env.integration"),
  override: true,
});
if (error) throw error;
assert.equal(process.env.MONGO_DB, "test", "Integration tests require MONGO_DB=test in .env.integration");
assert.ok(process.env.NEWS_MONGO_COLLECTION, "NEWS_MONGO_COLLECTION is required");
assert.ok(process.env.BOOKS_MONGO_COLLECTION, "BOOKS_MONGO_COLLECTION is required");
assert.notEqual(process.env.NEWS_MONGO_COLLECTION, process.env.BOOKS_MONGO_COLLECTION);

const app = require("../../server");
const { connectToMongoDB, closeMongoDBConnection, getMongoConfig, vectorizeText } = require("../../util");
const { cleanupCollections, INDEX_NAME } = require("./resources");

async function waitForIndex(collection, signal) {
  const deadline = Date.now() + 180000;
  while (Date.now() < deadline) {
    const [index] = await collection.listSearchIndexes(INDEX_NAME).toArray();
    if (index?.queryable) return;
    assert.notEqual(index?.status, "FAILED", `Index build failed: ${JSON.stringify(index?.statusDetail)}`);
    await delay(2000, undefined, { signal });
  }
  throw new Error(`Vector search index was not queryable within 180 seconds: ${collection.namespace}`);
}

function createSearchFixture() {
  let database;
  let server;
  let url;
  const text = "A robot explores space and makes friends with humans.";
  const names = [getMongoConfig("news").collection, getMongoConfig("books").collection];

  async function setup(signal) {
    const db = await connectToMongoDB();
    assert.equal(db.databaseName, "test");
    database = db;
    await cleanupCollections(db, names);

    const vector = await vectorizeText(text);
    assert.equal(vector.length, 512);
    assert.ok(vector.every(Number.isFinite));

    const collections = [];
    for (const dataset of ["news", "books"]) {
      const collection = await db.createCollection(getMongoConfig(dataset).collection);
      collections.push(collection);
      await collection.insertOne(
        dataset === "books"
          ? {
              id: "integration-book",
              book_name: "Integration Robot Book",
              summaries: text,
              categories: "Science fiction",
              description_vector: vector,
            }
          : {
              headline: "Integration Robot News",
              link: "https://example.com/integration-robot",
              short_description: text,
              description_vector: vector,
            },
      );
      await collection.createSearchIndex({
        name: INDEX_NAME,
        type: "vectorSearch",
        definition: {
          fields: [{ type: "vector", path: "description_vector", numDimensions: 512, similarity: "cosine" }],
        },
      });
    }
    await Promise.all(collections.map((collection) => waitForIndex(collection, signal)));

    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    url = `http://127.0.0.1:${server.address().port}`;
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
          "Integration test cleanup failed",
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

  return { text, setup, cleanup, post };
}

module.exports = { createSearchFixture };
