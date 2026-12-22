const path = require("node:path");
const { runScript } = require("../../src/mongodb/run-script");
const { loadReviews } = require("../../src/mongodb/loaders/load-reviews");
const { readReviews } = require("../../src/reviews-source");

const DEFAULT_CSV = "data/full/products.csv";
const csvPath = path.resolve(__dirname, "../..", process.argv[2] || DEFAULT_CSV);

runScript("Error during data loading:", async () => {
  console.log(`Loading ${csvPath}`);
  await loadReviews(readReviews(csvPath));
});
