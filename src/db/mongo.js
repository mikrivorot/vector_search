const { MongoClient, ServerApiVersion } = require("mongodb");
const { getMongoConfig } = require("../config");

let connection;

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

async function getCollection(dataset) {
  const db = await connectToMongoDB(dataset);
  return db.collection(getMongoConfig(dataset).collection);
}

async function closeMongoDBConnection() {
  if (connection) {
    const client = await connection;
    await client.close();
    connection = undefined;
    console.log("MongoDB connection closed");
  }
}

module.exports = { connectToMongoDB, getCollection, closeMongoDBConnection };
