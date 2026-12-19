const { describe, before, after, it } = require("node:test");
const { createSearchFixture } = require("./helpers");
require("./matchers");

describe("search integration", { timeout: 240000 }, () => {
  const fixture = createSearchFixture();
  before(async (t) => fixture.setup(t.signal));
  after(async () => fixture.cleanup());

  for (const route of ["/search/news", "/search/books", "/search"]) {
    it(`POST ${route} returns the seeded document`, async (t) => {
      //1. Preparation
      const body = { text: fixture.text };
      const expected =
        route === "/search/books"
          ? { book_name: "Integration Robot Book", summaries: fixture.text }
          : { headline: "Integration Robot News", link: "https://example.com/integration-robot" };

      //2. Execution
      const response = await fixture.post(route, body, t.signal);

      //3. Assertion
      await t.assert.searchResult(response, expected);
    });
  }

  for (const route of ["/search/news", "/search/books"]) {
    it(`POST ${route} rejects invalid text`, async (t) => {
      //1. Preparation
      const body = { text: " " };

      //2. Execution
      const response = await fixture.post(route, body, t.signal);

      //3. Assertion
      await t.assert.httpError(response, 400, "Text is required");
    });
  }
});
