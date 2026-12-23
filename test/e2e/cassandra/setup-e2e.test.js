const { describe, before, after, it } = require("node:test");
const assert = require("node:assert/strict");
const { createE2eFixture } = require("./helpers");
const { startDatasetFixture, checkDatasetSetup } = require("../dataset-fixture");

describe("Cassandra dataset setup", { timeout: 300000 }, () => {
  let dataset;
  let fixture;

  before(async (t) => {
    dataset = await startDatasetFixture();
    fixture = createE2eFixture({ port: 3102, datasetUrl: dataset.url });
    await fixture.setup(t.signal);
  });
  after(async () => {
    try {
      if (fixture) await fixture.cleanup();
    } finally {
      if (dataset) await dataset.cleanup();
    }
  });

  it("documents and loads the sample dataset with a task ID", async () => {
    const spec = await (await fixture.get("/openapi.json")).json();
    assert.ok(spec.paths["/setup/cassandra"].post);
    assert.ok(spec.paths["/setup/cassandra/{taskId}"].get);
    await checkDatasetSetup(fixture, dataset, "cassandra");
    assert.equal(await fixture.countRows(), 30);
  });
});
