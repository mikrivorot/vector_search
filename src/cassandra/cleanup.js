const { getCassandraConfig } = require("../config");
const { connectToCassandra } = require("./db");

const IDENTIFIER = /^[a-zA-Z][a-zA-Z0-9_]{0,47}$/;

async function cleanTable() {
  const { host, keyspace, table } = getCassandraConfig();
  if (!IDENTIFIER.test(keyspace ?? "") || !IDENTIFIER.test(table ?? "")) {
    throw new Error("CASSANDRA_KEYSPACE and CASSANDRA_TABLE must be valid CQL identifiers");
  }
  const target = `${keyspace}.${table}`;
  console.log(`Cleaning ${host}/${target}`);

  const client = await connectToCassandra();
  const exists = await client.execute(
    "SELECT table_name FROM system_schema.tables WHERE keyspace_name = ? AND table_name = ?",
    [keyspace, table],
    { prepare: true },
  );
  if (exists.rowLength === 0) {
    console.log("Table does not exist; nothing to clean. Run `npm run migrate:cassandra` first.");
    return;
  }

  // COUNT(*) scans the whole table; fine for this dataset size.
  const { rows } = await client.execute(`SELECT COUNT(*) AS count FROM ${target}`);
  console.log(`${rows[0].count} rows`);
  await client.execute(`TRUNCATE ${target}`);
  console.log(`Deleted all rows from ${target}.`);
}

module.exports = { cleanTable };
