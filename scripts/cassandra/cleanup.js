const { closeCassandraConnection } = require("../../src/cassandra/db");
const { cleanTable } = require("../../src/cassandra/cleanup");

async function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== "--yes")) throw new Error("Usage: node scripts/cassandra/cleanup.js [--yes]");
  try {
    await cleanTable();
  } finally {
    await closeCassandraConnection();
  }
}

main().catch((error) => {
  console.error("Cassandra cleanup failed:", error);
  process.exitCode = 1;
});
