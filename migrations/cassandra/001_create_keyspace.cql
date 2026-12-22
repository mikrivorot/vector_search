CREATE KEYSPACE IF NOT EXISTS ${KEYSPACE}
  WITH replication = ${REPLICATION}
  AND durable_writes = true;
