const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFile, spawn } = require("node:child_process");
const { once } = require("node:events");
const { Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const { promisify } = require("node:util");
const { readReviews } = require("./reviews-source");

const execFileAsync = promisify(execFile);
const DATASET_FILENAME = "Datafiniti_Amazon_Consumer_Reviews_of_Amazon_Products_May19.csv";
const DATASET_URL = `https://www.kaggle.com/api/v1/datasets/download/datafiniti/consumer-reviews-of-amazon-products?fileName=${DATASET_FILENAME}`;
const MAX_CSV_BYTES = 512 * 1024 * 1024;

async function extractDataset(archive, destination) {
  const unzip = spawn("unzip", ["-p", archive, DATASET_FILENAME], { stdio: ["ignore", "pipe", "inherit"] });
  let bytes = 0;
  const limit = new Transform({
    transform(chunk, encoding, callback) {
      bytes += chunk.length;
      callback(bytes > MAX_CSV_BYTES ? new Error("Dataset exceeds the extraction size limit") : null, chunk);
    },
  });
  try {
    const [, [code]] = await Promise.all([
      pipeline(unzip.stdout, limit, fs.createWriteStream(destination, { flags: "wx" })),
      once(unzip, "close"),
    ]);
    if (code !== 0) throw new Error(`Dataset extraction failed (exit code ${code})`);
  } finally {
    if (unzip.exitCode === null) unzip.kill();
  }
}

async function* checkedReviews(csvPath) {
  let found = false;
  for await (const row of readReviews(csvPath)) {
    if (!found && (!Object.hasOwn(row, "reviews.title") || !Object.hasOwn(row, "reviews.text"))) {
      throw new Error("Dataset is missing the required review columns");
    }
    found = true;
    yield row;
  }
  if (!found) throw new Error("Dataset contains no reviews");
}

async function withKaggleReviews(load, progress) {
  const testUrl = process.env.E2E_DATASET_URL;
  const url = new URL(testUrl || DATASET_URL);
  if (
    testUrl &&
    (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || url.username || url.password || url.search || url.hash)
  ) {
    throw new Error("E2E_DATASET_URL must point to a local HTTP fixture without credentials or a query");
  }
  const directory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "review-dataset-"));
  const archive = path.join(directory, "reviews.zip");
  const csvPath = path.join(directory, "products.csv");
  try {
    progress("downloading");
    await execFileAsync("curl", [
      "--fail",
      "--location",
      "--silent",
      "--show-error",
      "--proto",
      testUrl ? "=http" : "=https",
      "--proto-redir",
      "=https",
      ...(testUrl ? ["--noproxy", "127.0.0.1"] : []),
      "--max-time",
      "300",
      "--max-filesize",
      "268435456",
      "--output",
      archive,
      url.href,
    ]);
    progress("extracting");
    await extractDataset(archive, csvPath);
    progress("loading");
    await load(checkedReviews(csvPath));
  } finally {
    await fs.promises.rm(directory, { recursive: true, force: true });
  }
}

module.exports = { withKaggleReviews };
