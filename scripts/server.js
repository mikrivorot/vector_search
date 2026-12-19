const app = require("../src/api/app");
const { closeMongoDBConnection } = require("../src/db/mongo");

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

// Keep the shared connection open across requests; close it when the server stops.
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    server.close(async () => {
      try {
        await closeMongoDBConnection();
      } catch (error) {
        console.error("Error closing MongoDB connection:", error);
        process.exitCode = 1;
      }
    });
  });
}
