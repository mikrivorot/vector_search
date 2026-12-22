const { describe, before, after, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const csv = require("csv-parser");
const { createSearchFixture, TEST_CSV } = require("./helpers");
require("./matchers");

const QUERY_TITLE = "Great device with some issues, but overall great device.";

async function readReview(title) {
  for await (const row of fs.createReadStream(TEST_CSV).pipe(csv())) {
    if (row["reviews.title"] === title) return row;
  }
  throw new Error(`Review not found in ${TEST_CSV}: ${title}`);
}

describe("reviews search", { timeout: 300000 }, () => {
  const fixture = createSearchFixture();
  before(async (t) => fixture.setup(t.signal));
  after(async () => fixture.cleanup());

  it("loads every review from data/test/products.csv", async () => {
    //1. Preparation
    const expectedDocuments = 30;

    //2. Execution
    const documents = await fixture.countDocuments();

    //3. Assertion
    assert.equal(documents, expectedDocuments);
  });

  it("POST /search returns the review with identical title and text first", async (t) => {
    //1. Preparation
    const review = await readReview(QUERY_TITLE);
    const body = { text: `${review["reviews.title"]}. ${review["reviews.text"]}` };

    //2. Execution
    const response = await fixture.post("/search/mongodb", body, t.signal);

    //3. Assertion
    await t.assert.topMatch(response, QUERY_TITLE);
  });

  it("POST /search returns reviews_title, reviews_text, brand, and similarity", async (t) => {
    //1. Preparation
    const body = { text: "great tablet for kids" };

    //2. Execution
    const response = await fixture.post("/search/mongodb", body, t.signal);

    //3. Assertion
    await t.assert.searchShape(response, ["reviews_title", "reviews_text", "brand"]);
  });

  it("POST /search filters out off-topic matches below the minimum similarity", async (t) => {
    //1. Preparation
    const body = { text: "recipe for chocolate cake" };

    //2. Execution
    const response = await fixture.post("/search/mongodb", body, t.signal);

    //3. Assertion
    await t.assert.noMatches(response);
  });

  for (const body of [{}, { text: " " }]) {
    it(`POST /search rejects ${JSON.stringify(body)}`, async (t) => {
      //2. Execution
      const response = await fixture.post("/search/mongodb", body, t.signal);

      //3. Assertion
      await t.assert.httpError(response, 400, "Text is required");
    });
  }

  it("cleanup deletes test documents and requests index deletion without a confirmation flag", async (t) => {
    const output = await fixture.cleanData(t.signal);
    assert.match(output, /Requested deletion of reviews_embedding_index/);
    assert.equal(await fixture.countDocuments(), 0);
  });
});
