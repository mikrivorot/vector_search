const { runScript } = require("../src/run-script");
const { DATASET_NAMES } = require("../src/datasets");
const { cleanDataset } = require("../src/db/cleanup");

async function main(args) {
  const datasets = args.filter((arg) => arg !== "--yes");
  if (datasets.length > 1 || datasets.some((arg) => !DATASET_NAMES.includes(arg))) {
    throw new Error("Usage: node scripts/cleanup.js [news|books] [--yes]");
  }
  const confirmed = args.includes("--yes");
  if (!confirmed) {
    console.log(
      "Preview only. Pass --yes to delete ALL documents and the vector search index in the selected collections.",
    );
  }
  for (const dataset of datasets.length ? datasets : DATASET_NAMES) {
    await cleanDataset(dataset, confirmed);
  }
}

runScript("Cleanup failed:", () => main(process.argv.slice(2)));
