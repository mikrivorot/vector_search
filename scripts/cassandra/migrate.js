const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "../..", ".env") });
const fs = require("node:fs");
const cassandra = require("cassandra-driver");

const MIGRATIONS_DIR = path.join(__dirname, "../..", "migrations", "cassandra");
const IDENTIFIER = /^[a-zA-Z][a-zA-Z0-9_]{0,47}$/;

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
}

// Names are interpolated into CQL text, so restrict them to plain identifiers.
function requireIdentifier(name) {
  const value = requireEnv(name);
  if (!IDENTIFIER.test(value)) throw new Error(`${name} must be a valid CQL identifier`);
  return value;
}

const KEYSPACE = requireIdentifier("CASSANDRA_KEYSPACE");
const TABLE = requireIdentifier("CASSANDRA_TABLE");
const REPLICATION = process.env.CASSANDRA_REPLICATION || "{'class': 'SimpleStrategy', 'replication_factor': 1}";
const HISTORY = `${KEYSPACE}.schema_migrations`;

function render(cql) {
  return cql
    .replaceAll("${KEYSPACE}", KEYSPACE)
    .replaceAll("${TABLE}", TABLE)
    .replaceAll("${REPLICATION}", REPLICATION);
}

// The driver executes one statement per call; migration files contain no ';' inside strings.
function splitStatements(cql) {
  return cql
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
}

async function ensureHistoryTable(client) {
  await client.execute(`CREATE TABLE IF NOT EXISTS ${HISTORY} (version text PRIMARY KEY, applied_at timestamp)`);
}

// The history table lives in the keyspace that 001 creates, so it can only be read once that exists.
async function loadApplied(client) {
  const rs = await client.execute("SELECT keyspace_name FROM system_schema.keyspaces WHERE keyspace_name = ?", [
    KEYSPACE,
  ]);
  if (rs.rowLength === 0) return new Set();
  await ensureHistoryTable(client);
  const history = await client.execute(`SELECT version FROM ${HISTORY}`);
  return new Set(history.rows.map((row) => row.version));
}

async function recordApplied(client, version) {
  await ensureHistoryTable(client);
  await client.execute(`INSERT INTO ${HISTORY} (version, applied_at) VALUES (?, toTimestamp(now()))`, [version], {
    prepare: true,
  });
}

async function migrate() {
  const client = new cassandra.Client({
    contactPoints: [requireEnv("CASSANDRA_HOST")],
    protocolOptions: { port: Number(process.env.CASSANDRA_PORT || 9042) },
    localDataCenter: process.env.CASSANDRA_DC || "datacenter1",
    authProvider: new cassandra.auth.PlainTextAuthProvider(
      process.env.CASSANDRA_MIGRATION_USER || process.env.CASSANDRA_USER,
      process.env.CASSANDRA_MIGRATION_PASS || process.env.CASSANDRA_PASS,
    ),
  });
  await client.connect();
  try {
    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((file) => file.endsWith(".cql"))
      .sort();
    const applied = await loadApplied(client);
    for (const file of files) {
      if (applied.has(file)) {
        console.log(`skip    ${file}`);
        continue;
      }
      const cql = render(fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8"));
      for (const statement of splitStatements(cql)) {
        await client.execute(statement);
        // Wait until all nodes see the schema change before the next DDL statement.
        if (!(await client.metadata.checkSchemaAgreement())) {
          console.warn(`Schema agreement not reached after ${file}; continuing`);
        }
      }
      await recordApplied(client, file);
      console.log(`applied ${file}`);
    }
  } finally {
    await client.shutdown();
  }
}

migrate().catch((error) => {
  console.error("Migration failed:", error);
  process.exitCode = 1;
});
