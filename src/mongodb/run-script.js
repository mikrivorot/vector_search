const { closeMongoDBConnection } = require("./db/mongo");

async function runScript(errorMessage, task) {
  try {
    await task();
  } catch (error) {
    console.error(errorMessage, error);
    process.exitCode = 1;
  } finally {
    await closeMongoDBConnection();
  }
}

module.exports = { runScript };
