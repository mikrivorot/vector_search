require("dotenv").config();
const { MongoClient, ServerApiVersion } = require("mongodb");
const nodeUtil = require("node:util");
// tfjs-node 4.22 expects this utility, which Node 24 removed.
nodeUtil.isNullOrUndefined ??= (value) => value === null || value === undefined;
require("@tensorflow/tfjs-node");
const us_encoder = require("@tensorflow-models/universal-sentence-encoder");

const { MONGO_HOST, MONGO_PORT, MONGO_USER, MONGO_PASS, MONGO_DB, MONGO_COLLECTION } = process.env;

const uri = `mongodb+srv://${MONGO_USER}:${MONGO_PASS}@${MONGO_HOST}/?retryWrites=true&w=majority`;

let client;
let model;

async function loadModel() {
  if (!model) {
    // Load the pretrained encoder once and reuse it across requests.
    model = await us_encoder.load();
  }
}

async function vectorizeText(text) {
  await loadModel();
  // The encoder returns one 512-dimensional embedding for this text input.
  const embeddingsRequest = await model.embed(text);
  const vector = embeddingsRequest.arraySync()[0];
  return vector;
}

async function connectToMongoDB() {
  if (!client) {
    client = new MongoClient(uri, {
      serverApi: {
        version: ServerApiVersion.v1,
        strict: false,
        deprecationErrors: true,
      },
    });
    try {
      await client.connect();
      console.log("Connected to MongoDB Atlas");
    } catch (err) {
      console.error("Error connecting to MongoDB:", err);
      throw err;
    }
  }
  return client.db(MONGO_DB);
}

async function closeMongoDBConnection() {
  if (client) {
    await client.close();
    console.log("MongoDB connection closed");
    client = null;
  }
}

module.exports = { vectorizeText, connectToMongoDB, closeMongoDBConnection, MONGO_COLLECTION };
