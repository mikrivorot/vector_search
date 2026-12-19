const express = require("express");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./openapi");
const { vectorizeText, connectToMongoDB, closeMongoDBConnection, getMongoConfig } = require("./util");

const app = express();
app.use(express.json());
app.get("/openapi.json", (req, res) => res.json(openapi));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi));

function search(dataset) {
  const books = dataset === "books";
  return async (req, res) => {
    const text = req.body?.text;
    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).send({ error: "Text is required" });
    }

    try {
      const db = await connectToMongoDB(dataset);
      const collection = db.collection(getMongoConfig(dataset).collection);
      const query = await vectorizeText(text);
      const results = await collection
        .aggregate([
          {
            $vectorSearch: {
              index: "description_vector_index",
              path: "description_vector",
              queryVector: query,
              numCandidates: books ? 5 : 100,
              limit: 5,
            },
          },
          {
            $project: {
              _id: 0,
              ...(books ? { book_name: 1, summaries: 1 } : { link: 1, headline: 1 }),
              score: { $meta: "vectorSearchScore" },
            },
          },
          { $match: { score: { $gt: books ? 0.1 : 0.4 } } },
        ])
        .toArray();
      res.status(200).send(results);
    } catch (error) {
      console.error(`Error searching ${dataset}:`, error);
      res.status(500).send({ error: "Internal server error" });
    }
  };
}

app.post("/search", search("news"));
app.post("/search/news", search("news"));
app.post("/search/books", search("books"));

if (require.main === module) {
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
}

module.exports = app;
