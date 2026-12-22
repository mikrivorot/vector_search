const path = require("node:path");
const { closeCassandraConnection } = require("../../src/cassandra/db");
const { loadReviews } = require("../../src/cassandra/loader");
const { readReviews } = require("../../src/reviews-source");

async function main() {
  const csvPath = path.resolve(__dirname, "../..", process.argv[2] || "data/full/products.csv");
  try {
    console.log(`Loading ${csvPath}`);
    await loadReviews(readReviews(csvPath));
  } finally {
    await closeCassandraConnection();
  }
}

main().catch((error) => {
  console.error("Cassandra loading failed:", error);
  process.exitCode = 1;
});
