const assert = require("node:assert/strict");
const { assert: customAssertions } = require("node:test");
const { SEARCH } = require("../../../src/mongodb/reviews");

customAssertions.register("topMatch", async (response, expectedTitle) => {
  assert.equal(response.status, 200, "Search should return HTTP 200");
  const results = await response.json();
  assert.ok(Array.isArray(results), "Search response should be an array");
  assert.ok(results.length >= 1 && results.length <= 3, `Search should return 1-3 matches, received ${results.length}`);
  const [best] = results;
  assert.equal(best.reviews_title, expectedTitle, "Best match should be the expected review");
  // bge embeds queries with an instruction prefix, so identical text scores ~0.93 rather than 1.
  assert.ok(best.similarity > 0.9 && best.similarity <= 1, `Expected similarity in (0.9, 1], got ${best.similarity}`);
  for (let i = 1; i < results.length; i++) {
    assert.ok(results[i - 1].similarity >= results[i].similarity, "Results should be ordered by similarity");
  }
});

customAssertions.register("searchShape", async (response, fields) => {
  assert.equal(response.status, 200, "Search should return HTTP 200");
  const results = await response.json();
  assert.ok(Array.isArray(results), "Search response should be an array");
  assert.ok(results.length >= 1 && results.length <= 3, `Search should return 1-3 matches, received ${results.length}`);
  for (const result of results) {
    assert.deepEqual(Object.keys(result).sort(), [...fields, "similarity"].sort(), "Unexpected result fields");
    assert.ok(
      result.similarity >= SEARCH.minScore && result.similarity <= 1,
      `Similarity out of [${SEARCH.minScore}, 1]: ${result.similarity}`,
    );
  }
});

customAssertions.register("noMatches", async (response) => {
  assert.equal(response.status, 200, "Search should return HTTP 200");
  assert.deepEqual(
    await response.json(),
    { message: "No similar reviews found." },
    "Weak matches should be filtered out",
  );
});

customAssertions.register("httpError", async (response, status, message) => {
  assert.equal(response.status, status, `Request should return HTTP ${status}`);
  assert.deepEqual(await response.json(), { error: message }, "Response should contain the expected error");
});
