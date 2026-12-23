const assert = require("node:assert/strict");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const cassandra = require("cassandra-driver");
const { getCassandraConfig } = require("../../../src/config");
const { runNode } = require("../run-node");

const ROOT = path.join(__dirname, "../../..");
require("dotenv").config({ path: path.join(ROOT, ".env") });

async function startServer(env, signal) {
  const server = spawn(process.execPath, ["scripts/server.js"], { cwd: ROOT, env, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  server.stderr.on("data", (chunk) => {
    output += chunk;
    process.stderr.write(chunk);
  });
  let onAbort;
  try {
    await new Promise((resolve, reject) => {
      onAbort = () => reject(signal.reason);
      if (signal?.aborted) return onAbort();
      signal?.addEventListener("abort", onAbort, { once: true });
      server.stdout.on("data", (chunk) => {
        output += chunk;
        if (output.includes("Server is running")) resolve();
      });
      server.once("error", reject);
      server.once("exit", (code) =>
        reject(new Error(`scripts/server.js exited with ${code} before listening:\n${output}`)),
      );
    });
  } catch (error) {
    await stopServer(server);
    throw error;
  } finally {
    signal?.removeEventListener("abort", onAbort);
  }
  return server;
}

async function stopServer(server) {
  if (!server?.pid || server.exitCode !== null || server.signalCode !== null) return;
  server.kill("SIGTERM");
  await once(server, "exit");
}

function createClient() {
  const config = getCassandraConfig();
  return new cassandra.Client({
    contactPoints: [config.host],
    protocolOptions: { port: config.port },
    localDataCenter: config.dataCenter,
    authProvider: new cassandra.auth.PlainTextAuthProvider(config.user, config.pass),
  });
}

async function dropE2eKeyspace(client, keyspace) {
  if (!/^products_[a-f0-9]{32}_e2e$/.test(keyspace)) throw new Error(`Refusing to drop keyspace: ${keyspace}`);
  await client.execute(`DROP KEYSPACE IF EXISTS ${keyspace}`);
  const rs = await client.execute("SELECT keyspace_name FROM system_schema.keyspaces WHERE keyspace_name = ?", [
    keyspace,
  ]);
  assert.equal(rs.rowLength, 0, `Cleanup failed: keyspace ${keyspace} still exists`);
}

/**
 * Full e2e fixture against the Cassandra started by `docker compose up`:
 * migrate -> load data -> start server.js, then drop the e2e keyspace and stop the server.
 */
function createE2eFixture({ loader, port, datasetUrl }) {
  const keyspace = `products_${randomUUID().replaceAll("-", "")}_e2e`;
  const { table, host, port: cassandraPort, dataCenter } = getCassandraConfig();
  // Child processes load .env too, but dotenv never overrides variables that are already set.
  const env = {
    ...process.env,
    CASSANDRA_KEYSPACE: keyspace,
    CASSANDRA_TABLE: table,
    CASSANDRA_HOST: host,
    CASSANDRA_PORT: String(cassandraPort),
    CASSANDRA_DC: dataCenter,
    PORT: String(port),
    NODE_USE_SYSTEM_CA: "1",
    NODE_USE_ENV_PROXY: "1",
    ENABLE_DATASET_SETUP: datasetUrl ? "true" : "false",
    ...(datasetUrl ? { E2E_DATASET_URL: datasetUrl } : {}),
  };
  const url = `http://127.0.0.1:${port}`;
  let client;
  let server;
  let canCleanup = false;

  async function setup(signal) {
    client = createClient();
    await client.connect();
    const existing = await client.execute("SELECT keyspace_name FROM system_schema.keyspaces WHERE keyspace_name = ?", [
      keyspace,
    ]);
    assert.equal(existing.rowLength, 0, `Test keyspace already exists: ${keyspace}`);
    canCleanup = true;
    await runNode("scripts/cassandra/migrate.js", env, signal);
    if (loader) await runNode(loader, env, signal);
    server = await startServer(env, signal);
  }

  async function countRows() {
    const rs = await client.execute(`SELECT COUNT(*) AS count FROM ${keyspace}.${table}`);
    return Number(rs.rows[0].count);
  }

  async function cleanData(signal) {
    assert.ok(canCleanup, "Test keyspace must be initialized before cleanup");
    await runNode("scripts/cassandra/cleanup.js", env, signal);
  }

  async function cleanup() {
    const results = [];
    for (const task of [
      () => stopServer(server),
      () => (client && canCleanup ? dropE2eKeyspace(client, keyspace) : Promise.resolve()),
      () => client?.shutdown(),
    ]) {
      try {
        await task();
      } catch (reason) {
        results.push({ status: "rejected", reason });
      }
    }
    const failures = results.filter((result) => result.status === "rejected");
    if (failures.length) {
      throw new AggregateError(
        failures.map((result) => result.reason),
        "E2E cleanup failed",
      );
    }
    if (client && canCleanup) console.log(`Cleanup verified: keyspace ${keyspace} dropped, server stopped.`);
  }

  async function post(route, body, signal) {
    return fetch(url + route, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  }

  async function get(route, signal) {
    return fetch(url + route, { signal });
  }

  return { setup, cleanup, get, post, countRows, cleanData };
}

module.exports = { createE2eFixture, ROOT };
