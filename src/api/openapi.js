function searchOperation(summary, operationId, resultSchema, example) {
  return {
    tags: ["Search"],
    summary,
    operationId,
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/SearchRequest" },
          example: { text: example },
        },
      },
    },
    responses: {
      200: {
        description: "Up to five matching documents, or an empty array if no matches are found.",
        content: {
          "application/json": {
            schema: { type: "array", items: { $ref: `#/components/schemas/${resultSchema}` } },
          },
        },
      },
      400: errorResponse("Missing, blank, or non-string text.", "Text is required"),
      500: errorResponse("Search failed.", "Internal server error"),
    },
  };
}

function errorResponse(description, error) {
  return {
    description,
    content: {
      "application/json": {
        schema: { $ref: "#/components/schemas/ErrorResponse" },
        example: { error },
      },
    },
  };
}

module.exports = {
  openapi: "3.0.3",
  info: { title: "News and Books Vector Search API", version: "1.0.0" },
  servers: [{ url: "/" }],
  paths: {
    "/search/news": {
      post: searchOperation("Search news", "searchNews", "NewsResult", "news about the weather"),
    },
    "/search/books": {
      post: searchOperation("Search books", "searchBooks", "BookResult", "a story about robots"),
    },
    "/search": {
      post: searchOperation("Search news (legacy alias)", "searchNewsAlias", "NewsResult", "news about the weather"),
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
      NewsResult: {
        type: "object",
        properties: {
          link: { type: "string" },
          headline: { type: "string" },
          score: { type: "number", minimum: 0, maximum: 1 },
        },
      },
      BookResult: {
        type: "object",
        properties: {
          book_name: { type: "string" },
          summaries: { type: "string" },
          score: { type: "number", minimum: 0, maximum: 1 },
        },
      },
      ErrorResponse: {
        type: "object",
        required: ["error"],
        properties: { error: { type: "string" } },
      },
    },
  },
};
