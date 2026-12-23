function errorResponse(description, error) {
  return {
    description,
    content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" }, example: { error } } },
  };
}

module.exports = {
  openapi: "3.0.3",
  info: { title: "Product Reviews Vector Search API", version: "2.0.0" },
  servers: [{ url: "/" }],
  tags: [
    { name: "MongoDB", description: "Search with MongoDB Atlas Vector Search and bge embeddings." },
    { name: "Cassandra", description: "Search with Cassandra SAI and MiniLM embeddings." },
  ],
  paths: {
    "/search": {
      post: {
        tags: ["MongoDB"],
        summary: "Search product reviews (MongoDB alias)",
        operationId: "searchReviews",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SearchRequest" },
              example: { text: "was working well, but lately does not work at all" },
            },
          },
        },
        responses: {
          200: {
            description: "Up to 3 reviews above the configured similarity threshold, or a message when none match.",
            content: {
              "application/json": {
                schema: {
                  oneOf: [
                    { type: "array", items: { $ref: "#/components/schemas/ReviewResult" } },
                    { $ref: "#/components/schemas/NoMatches" },
                  ],
                },
              },
            },
          },
          400: errorResponse("Missing, blank, or non-string text.", "Text is required"),
          500: errorResponse("Search failed.", "Internal server error"),
        },
      },
    },
  },
  components: {
    schemas: {
      SearchRequest: {
        type: "object",
        required: ["text"],
        properties: {
          text: { type: "string", minLength: 1, pattern: "\\S", description: "Non-blank text to embed and search." },
        },
      },
      ReviewResult: {
        type: "object",
        properties: {
          reviews_title: { type: "string" },
          reviews_text: { type: "string" },
          brand: { type: "string" },
          similarity: { type: "number", minimum: 0, maximum: 1 },
        },
      },
      NoMatches: {
        type: "object",
        properties: { message: { type: "string", example: "No similar reviews found." } },
      },
      ErrorResponse: { type: "object", required: ["error"], properties: { error: { type: "string" } } },
    },
  },
};

const mongoSearch = module.exports.paths["/search"].post;
module.exports.paths["/search/mongodb"] = {
  post: { ...mongoSearch, summary: "Search with MongoDB and bge", operationId: "searchMongoDB" },
};
module.exports.paths["/search/cassandra"] = {
  post: {
    ...mongoSearch,
    tags: ["Cassandra"],
    summary: "Search with Cassandra and MiniLM",
    operationId: "searchCassandra",
  },
};

for (const backend of ["mongodb", "cassandra"]) {
  const tag = backend === "mongodb" ? "MongoDB" : "Cassandra";
  module.exports.paths[`/setup/${backend}`] = {
    post: {
      tags: [tag],
      summary: `Start Kaggle May 2019 reviews setup for ${tag}`,
      description:
        "Disabled by default. Loads the May 2019 CSV only into an empty database. Only one setup may run at a time.",
      operationId: `start${tag}Setup`,
      responses: {
        202: {
          description: "Setup started. Use the returned task ID to check progress.",
          content: { "application/json": { schema: { $ref: "#/components/schemas/SetupTask" } } },
        },
        409: errorResponse(
          "The database is not empty or another setup is running.",
          "Database already contains reviews",
        ),
        500: errorResponse("The database could not be checked.", "Could not check the database; see server logs"),
        503: errorResponse("Setup is disabled.", "Dataset setup is disabled"),
      },
    },
  };
  module.exports.paths[`/setup/${backend}/{taskId}`] = {
    get: {
      tags: [tag],
      summary: `Check ${tag} dataset setup status`,
      operationId: `get${tag}SetupStatus`,
      parameters: [{ name: "taskId", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
      responses: {
        200: {
          description: "Current task status. Task history is lost if the API restarts.",
          content: { "application/json": { schema: { $ref: "#/components/schemas/SetupTask" } } },
        },
        404: errorResponse("Task not found.", "Task not found"),
        503: errorResponse("Setup is disabled.", "Dataset setup is disabled"),
      },
    },
  };
}

module.exports.components.schemas.SetupTask = {
  type: "object",
  required: ["id", "backend", "status", "stage"],
  properties: {
    id: { type: "string", format: "uuid" },
    backend: { type: "string", enum: ["mongodb", "cassandra"] },
    status: { type: "string", enum: ["running", "completed", "failed"] },
    stage: { type: "string", example: "loading" },
    error: { type: "string" },
  },
};
