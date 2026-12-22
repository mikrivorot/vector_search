const { INDEX_NAME } = require("../db/vector-index");
const { SEARCH } = require("../reviews");

function buildSearchPipeline(queryVector) {
  const { limit, numCandidates, minScore, fields } = SEARCH;
  return [
    { $vectorSearch: { index: INDEX_NAME, path: "embedding", queryVector, numCandidates, limit } },
    {
      $project: {
        _id: 0,
        ...Object.fromEntries(fields.map((field) => [field, 1])),
        similarity: { $meta: "vectorSearchScore" },
      },
    },
    { $match: { similarity: { $gte: minScore } } },
  ];
}

module.exports = { buildSearchPipeline };
