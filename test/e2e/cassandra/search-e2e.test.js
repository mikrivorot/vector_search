const { describe, before, after, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const csv = require("csv-parser");
const { createE2eFixture, ROOT } = require("./helpers");
require("./matchers");

const TEST_CSV = "data/test/products.csv";
const QUERY_TITLE = "Great device with some issues, but overall great device.";

async function readReview(title) {
  for await (const row of fs.createReadStream(path.join(ROOT, TEST_CSV)).pipe(csv())) {
    if (row["reviews.title"] === title) return row;
  }
  throw new Error(`Review not found in ${TEST_CSV}: ${title}`);
}

describe("products search", { timeout: 300000 }, () => {
  const fixture = createE2eFixture({
    loader: ["scripts/cassandra/load.js", TEST_CSV],
    port: 3101,
  });
  before(async (t) => fixture.setup(t.signal));
  after(async () => fixture.cleanup());

  it("loads every product review from data/test/products.csv", async () => {
    //1. Preparation
    const expectedRows = 30;

    //2. Execution
    const rows = await fixture.countRows();

    //3. Assertion
    assert.equal(rows, expectedRows);
  });

  it("POST /search returns the review with identical title and text first", async (t) => {
    //1. Preparation
    const review = await readReview(QUERY_TITLE);
    const body = { text: `${review["reviews.title"]}. ${review["reviews.text"]}` };

    //2. Execution
    const response = await fixture.post("/search/cassandra", body, t.signal);

    //3. Assertion
    await t.assert.topMatch(response, "reviews_title", QUERY_TITLE);
  });

  it("POST /search returns reviews_title, reviews_text, brand, and similarity", async (t) => {
    //1. Preparation
    const body = { text: "great tablet for kids" };

    //2. Execution
    const response = await fixture.post("/search/cassandra", body, t.signal);

    //3. Assertion
    await t.assert.searchShape(response, ["reviews_title", "reviews_text", "brand"]);
  });

  it("POST /search filters out off-topic matches below the minimum similarity", async (t) => {
    //1. Preparation
    const body = { text: "recipe for chocolate cake" };

    //2. Execution
    const response = await fixture.post("/search/cassandra", body, t.signal);

    //3. Assertion
    await t.assert.noMatches(response);
  });

  it("POST /search rejects missing text", async (t) => {
    //1. Preparation
    const body = {};

    //2. Execution
    const response = await fixture.post("/search/cassandra", body, t.signal);

    //3. Assertion
    await t.assert.httpError(response, 400, "Text is required");
  });

  it("cleanup deletes test rows without a confirmation flag", async (t) => {
    await fixture.cleanData(t.signal);
    assert.equal(await fixture.countRows(), 0);
  });
});
