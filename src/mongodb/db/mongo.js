const { MongoClient, ServerApiVersion } = require("mongodb");
const { getMongoConfig } = require("../../config");

let connection;

function buildUri(config) {
  // MONGO_URI (e.g. local Atlas in Docker) takes precedence over the Atlas SRV settings.
  if (process.env.MONGO_URI) return process.env.MONGO_URI;
  return `mongodb+srv://${encodeURIComponent(config.user)}:${encodeURIComponent(config.pass)}@${config.host}/?retryWrites=true&w=majority`;
}

// Host shown in logs: the real connection target, never credentials.
function describeTarget(config) {
  return process.env.MONGO_URI ? new URL(process.env.MONGO_URI).host : config.host;
}

async function connectToMongoDB() {
  const config = getMongoConfig();
  if (!connection) {
    const uri = buildUri(config);
    const client = new MongoClient(uri, {
      serverApi: { version: ServerApiVersion.v1, strict: false, deprecationErrors: true },
    });
    connection = client
      .connect()
      .then(() => {
        console.log("Connected to MongoDB");
        return client;
      })
      .catch(async (error) => {
        connection = undefined;
        console.error("Error connecting to MongoDB:", error);
        await client.close();
        throw error;
      });
  }
  const client = await connection;
  return client.db(config.database);
}

async function getCollection() {
  const db = await connectToMongoDB();
  return db.collection(getMongoConfig().collection);
}

// Atlas can only create a search index on an existing collection, so create it (empty) if needed.
async function ensureCollection() {
  const db = await connectToMongoDB();
  const name = getMongoConfig().collection;
  if (!(await db.listCollections({ name }, { nameOnly: true }).hasNext())) {
    await db.createCollection(name);
    console.log(`Created collection ${db.databaseName}.${name}`);
  }
  return db.collection(name);
}

async function closeMongoDBConnection() {
  if (connection) {
    const client = await connection;
    await client.close();
    connection = undefined;
    console.log("MongoDB connection closed");
  }
}

module.exports = { connectToMongoDB, getCollection, ensureCollection, closeMongoDBConnection, describeTarget };
