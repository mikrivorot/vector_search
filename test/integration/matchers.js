const assert = require("node:assert/strict");
const { assert: customAssertions } = require("node:test");

customAssertions.register("searchResult", async (response, expected) => {
  assert.equal(response.status, 200, "Search should return HTTP 200");
  const results = await response.json();
  assert.ok(Array.isArray(results), "Search response should be an array");
  assert.equal(results.length, 1, "Search should return exactly the seeded document");
  const [{ score, ...document }] = results;
  assert.deepEqual(document, expected, "Search result should contain only the expected projected fields");
  assert.equal(typeof score, "number", "Search score should be a number");
  assert.ok(score > 0.99 && score <= 1, `Identical text should have a score in (0.99, 1], received ${score}`);
});

customAssertions.register("httpError", async (response, status, message) => {
  assert.equal(response.status, status, `Request should return HTTP ${status}`);
  assert.deepEqual(await response.json(), { error: message }, "Response should contain the expected error");
});
