const assert = require("node:assert/strict");
const { assert: customAssertions } = require("node:test");

customAssertions.register("topMatch", async (response, field, expected) => {
  assert.equal(response.status, 200, "Search should return HTTP 200");
  const results = await response.json();
  assert.ok(Array.isArray(results), "Search response should be an array");
  assert.ok(results.length >= 1 && results.length <= 3, "Search should return 1-3 matches");
  const [best] = results;
  assert.equal(best[field], expected, `Best match ${field} should be the expected review`);
  assert.equal(typeof best.similarity, "number", "Similarity should be a number");
  assert.ok(best.similarity > 0.99, `Identical text should have similarity > 0.99, received ${best.similarity}`);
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
    assert.ok(result.similarity >= 0 && result.similarity <= 1, `Similarity out of [0, 1]: ${result.similarity}`);
  }
});

customAssertions.register("httpError", async (response, status, message) => {
  assert.equal(response.status, status, `Request should return HTTP ${status}`);
  assert.deepEqual(await response.json(), { error: message }, "Response should contain the expected error");
});

customAssertions.register("noMatches", async (response) => {
  assert.equal(response.status, 200, "Search should return HTTP 200");
  assert.deepEqual(
    await response.json(),
    { message: "No similar reviews found." },
    "Weak matches should be filtered out",
  );
});
