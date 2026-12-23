const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { setTimeout: delay } = require("node:timers/promises");
const { promisify } = require("node:util");
const { readReviews } = require("../../src/reviews-source");

const execFileAsync = promisify(execFile);
const TEST_CSV = path.join(__dirname, "../../data/test/products.csv");
const DATASET_FILENAME = "Datafiniti_Amazon_Consumer_Reviews_of_Amazon_Products_May19.csv";
const DATASET_COLUMNS = [
  "id",
  "dateAdded",
  "dateUpdated",
  "name",
  "asins",
  "brand",
  "categories",
  "primaryCategories",
  "imageURLs",
  "keys",
  "manufacturer",
  "manufacturerNumber",
  "reviews.date",
  "reviews.dateSeen",
  "reviews.didPurchase",
  "reviews.doRecommend",
  "reviews.id",
  "reviews.numHelpful",
  "reviews.rating",
  "reviews.sourceURLs",
  "reviews.text",
  "reviews.title",
  "reviews.username",
  "sourceURLs",
];

async function startDatasetFixture() {
  const directory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "e2e-dataset-"));
  const archive = path.join(directory, "reviews.zip");
  let release;
  const ready = new Promise((resolve) => (release = resolve));
  let requested;
  const requestReceived = new Promise((resolve) => (requested = resolve));
  let server;
  try {
    const lines = [DATASET_COLUMNS.join(",")];
    for await (const row of readReviews(TEST_CSV)) {
      lines.push(DATASET_COLUMNS.map((column) => `"${(row[column] || "").replaceAll('"', '""')}"`).join(","));
    }
    await fs.promises.writeFile(path.join(directory, DATASET_FILENAME), lines.join("\n"));
    await execFileAsync("zip", ["-q", archive, DATASET_FILENAME], { cwd: directory });
    server = http.createServer(async (req, res) => {
      if (req.url === "/failure") {
        res.writeHead(500);
        res.end();
        return;
      }
      requested();
      await ready;
      res.writeHead(200, { "Content-Type": "application/zip" });
      const stream = fs.createReadStream(archive);
      stream.on("error", (error) => res.destroy(error));
      stream.pipe(res);
    });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
  } catch (error) {
    await fs.promises.rm(directory, { recursive: true, force: true });
    throw error;
  }
  return {
    url: `http://127.0.0.1:${server.address().port}/reviews.zip`,
    requestReceived,
    release,
    async cleanup() {
      release();
      await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
      await fs.promises.rm(directory, { recursive: true, force: true });
    },
  };
}

async function waitForTask(fixture, backend, id) {
  const deadline = Date.now() + 240000;
  while (Date.now() < deadline) {
    const response = await fixture.get(`/setup/${backend}/${id}`);
    assert.equal(response.status, 200);
    const task = await response.json();
    if (task.status !== "running") return task;
    await delay(500);
  }
  throw new Error(`Dataset setup ${id} did not finish within 240 seconds`);
}

async function checkDatasetSetup(fixture, dataset, backend) {
  const response = await fixture.post(`/setup/${backend}`, {});
  const task = await response.json();
  let finished;
  try {
    assert.equal(response.status, 202);
    assert.match(task.id, /^[0-9a-f-]{36}$/);
    await Promise.race([
      dataset.requestReceived,
      delay(15000, undefined, { ref: false }).then(() => {
        throw new Error("Dataset download did not reach the local fixture");
      }),
    ]);
    const status = await fixture.get(`/setup/${backend}/${task.id}`);
    assert.equal(status.status, 200);
    assert.equal((await status.json()).status, "running");
    const concurrent = await fixture.post(`/setup/${backend}`, {});
    assert.equal(concurrent.status, 409);
  } finally {
    dataset.release();
    if (task.id) finished = await waitForTask(fixture, backend, task.id);
  }

  assert.equal(finished.status, "completed", finished.error);
  const repeated = await fixture.post(`/setup/${backend}`, {});
  assert.equal(repeated.status, 409);
  assert.equal((await repeated.json()).error, "Database already contains reviews");
}

module.exports = { startDatasetFixture, checkDatasetSetup, waitForTask };
