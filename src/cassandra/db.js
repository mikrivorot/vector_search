const cassandra = require("cassandra-driver");
const { getCassandraConfig } = require("../config");

const TimeUuid = cassandra.types.TimeUuid;

// Schema is managed by `npm run migrate:cassandra`; see migrations/cassandra/.
let connection;

async function connectToCassandra() {
  if (!connection) {
    const config = getCassandraConfig();
    const client = new cassandra.Client({
      contactPoints: [config.host],
      protocolOptions: { port: config.port },
      localDataCenter: config.dataCenter,
      authProvider: new cassandra.auth.PlainTextAuthProvider(config.user, config.pass),
    });
    connection = client
      .connect()
      .then(() => {
        console.log("Connected to Cassandra");
        return client;
      })
      .catch(async (error) => {
        connection = undefined;
        await client.shutdown();
        throw error;
      });
  }
  return connection;
}

async function closeCassandraConnection() {
  if (connection) {
    const client = await connection;
    connection = undefined;
    await client.shutdown();
    console.log("Cassandra connection closed");
  }
}

function getTableName() {
  const { keyspace, table } = getCassandraConfig();
  return `${keyspace}.${table}`;
}

module.exports = { connectToCassandra, closeCassandraConnection, getTableName, TimeUuid };
