const { runScript } = require("../../src/mongodb/run-script");
const { cleanCollection } = require("../../src/mongodb/db/cleanup");

async function main(args) {
  if (args.some((arg) => arg !== "--yes")) {
    throw new Error("Usage: node scripts/mongodb/cleanup.js [--yes]");
  }
  await cleanCollection();
}

runScript("Cleanup failed:", () => main(process.argv.slice(2)));
