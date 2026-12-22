const app = require("../src/api/app");
const { closeMongoDBConnection } = require("../src/mongodb/db/mongo");
const { closeCassandraConnection } = require("../src/cassandra/db");

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

// Keep the shared connection open across requests; close it when the server stops.
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    server.close(async () => {
      try {
        const results = await Promise.allSettled([closeMongoDBConnection(), closeCassandraConnection()]);
        const errors = results.filter((result) => result.status === "rejected").map((result) => result.reason);
        if (errors.length) throw new AggregateError(errors, "Database shutdown failed");
      } catch (error) {
        console.error("Error closing database connections:", error);
        process.exitCode = 1;
      }
    });
  });
}
