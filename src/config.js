const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

function getMongoConfig() {
  return {
    host: process.env.MONGO_HOST,
    user: process.env.MONGO_USER,
    pass: process.env.MONGO_PASS,
    database: process.env.MONGO_DB,
    collection: process.env.REVIEWS_MONGO_COLLECTION,
  };
}

function getCassandraConfig() {
  return {
    host: process.env.CASSANDRA_HOST || "127.0.0.1",
    port: Number(process.env.CASSANDRA_PORT || 9043),
    dataCenter: process.env.CASSANDRA_DC || "datacenter1",
    user: process.env.CASSANDRA_USER,
    pass: process.env.CASSANDRA_PASS,
    keyspace: process.env.CASSANDRA_KEYSPACE || "products_ks",
    table: process.env.CASSANDRA_TABLE || "products",
  };
}

module.exports = { getMongoConfig, getCassandraConfig };
