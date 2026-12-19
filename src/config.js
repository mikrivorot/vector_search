const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const { getDataset } = require("./datasets");

function getMongoConfig(dataset = "news") {
  const { collectionEnv } = getDataset(dataset);
  return {
    host: process.env.MONGO_HOST,
    user: process.env.MONGO_USER,
    pass: process.env.MONGO_PASS,
    database: process.env.MONGO_DB,
    collection: process.env[collectionEnv],
  };
}

module.exports = { getMongoConfig };
