const { describe, before, after, it } = require("node:test");
const assert = require("node:assert/strict");
const { createSearchFixture } = require("./helpers");
const { startDatasetFixture, checkDatasetSetup, waitForTask } = require("../dataset-fixture");

describe("MongoDB dataset setup", { timeout: 300000 }, () => {
  const fixture = createSearchFixture({ preload: false });
  const previousEnabled = process.env.ENABLE_DATASET_SETUP;
  const previousUrl = process.env.E2E_DATASET_URL;
  let dataset;

  before(async (t) => {
    process.env.ENABLE_DATASET_SETUP = "false";
    dataset = await startDatasetFixture();
    process.env.E2E_DATASET_URL = dataset.url;
    await fixture.setup(t.signal);
  });
  after(async () => {
    try {
      await fixture.cleanup();
    } finally {
      if (dataset) await dataset.cleanup();
      if (previousEnabled === undefined) delete process.env.ENABLE_DATASET_SETUP;
      else process.env.ENABLE_DATASET_SETUP = previousEnabled;
      if (previousUrl === undefined) delete process.env.E2E_DATASET_URL;
      else process.env.E2E_DATASET_URL = previousUrl;
    }
  });

  it("documents setup and rejects it when disabled", async () => {
    const spec = await (await fixture.get("/openapi.json")).json();
    assert.ok(spec.paths["/setup/mongodb"].post);
    assert.ok(spec.paths["/setup/mongodb/{taskId}"].get);
    assert.equal((await fixture.post("/setup/mongodb", {})).status, 503);
  });

  it("reports a download failure without inserting reviews", async () => {
    process.env.ENABLE_DATASET_SETUP = "true";
    process.env.E2E_DATASET_URL = new URL("/failure", dataset.url).href;
    try {
      const response = await fixture.post("/setup/mongodb", {});
      assert.equal(response.status, 202);
      const { id } = await response.json();
      const result = await waitForTask(fixture, "mongodb", id);
      assert.equal(result.status, "failed");
      assert.match(result.error, /Dataset setup failed/);
      assert.equal(await fixture.countDocuments(), 0);
    } finally {
      process.env.E2E_DATASET_URL = dataset.url;
    }
  });

  it("loads the sample dataset and reports its task status", async () => {
    process.env.ENABLE_DATASET_SETUP = "true";
    await checkDatasetSetup(fixture, dataset, "mongodb");
    assert.equal(await fixture.countDocuments(), 30);
  });
});
