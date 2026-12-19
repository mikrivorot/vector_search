require("dotenv").config({ path: require("node:path").join(__dirname, ".env") });
const { MongoClient, ServerApiVersion } = require("mongodb");
const nodeUtil = require("node:util");
// tfjs-node 4.22 expects this utility, which Node 24 removed.
nodeUtil.isNullOrUndefined ??= (value) => value === null || value === undefined;
require("@tensorflow/tfjs-node");
const us_encoder = require("@tensorflow-models/universal-sentence-encoder");

let connection;
let tenzotModelPromise;

function getMongoConfig(dataset = "news") {
  if (dataset !== "news" && dataset !== "books") {
    throw new Error(`Unknown dataset: ${dataset}`);
  }
  const books = dataset === "books";
  return {
    host: process.env.MONGO_HOST,
    user: process.env.MONGO_USER,
    pass: process.env.MONGO_PASS,
    database: process.env.MONGO_DB,
    collection: books ? process.env.BOOKS_MONGO_COLLECTION : process.env.NEWS_MONGO_COLLECTION,
  };
}

async function vectorizeText(text) {
  if (!tenzotModelPromise) {
    tenzotModelPromise = us_encoder.load().catch((error) => {
      tenzotModelPromise = undefined;
      throw error;
    });
  }
  const model = await tenzotModelPromise;
  // The encoder returns one 512-dimensional embedding for this text input.
  const embeddingsRequest = await model.embed(text);
  try {
    return embeddingsRequest.arraySync()[0];
  } finally {
    embeddingsRequest.dispose();
  }
}

async function connectToMongoDB(dataset = "news") {
  const config = getMongoConfig(dataset);
  if (!connection) {
    const uri = `mongodb+srv://${encodeURIComponent(config.user)}:${encodeURIComponent(config.pass)}@${config.host}/?retryWrites=true&w=majority`;
    const client = new MongoClient(uri, {
      serverApi: { version: ServerApiVersion.v1, strict: false, deprecationErrors: true },
    });
    connection = client
      .connect()
      .then(() => {
        console.log("Connected to MongoDB Atlas");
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

async function closeMongoDBConnection() {
  if (connection) {
    const client = await connection;
    await client.close();
    connection = undefined;
    console.log("MongoDB connection closed");
  }
}

module.exports = { vectorizeText, connectToMongoDB, closeMongoDBConnection, getMongoConfig };
