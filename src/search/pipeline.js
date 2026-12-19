const { getDataset } = require("../datasets");
const { INDEX_NAME } = require("../db/vector-index");

function buildSearchPipeline(dataset, queryVector) {
  const { numCandidates, minScore, fields } = getDataset(dataset).search;
  return [
    {
      $vectorSearch: {
        index: INDEX_NAME,
        path: "description_vector",
        queryVector,
        numCandidates,
        limit: 5,
      },
    },
    {
      $project: {
        _id: 0,
        ...Object.fromEntries(fields.map((field) => [field, 1])),
        score: { $meta: "vectorSearchScore" },
      },
    },
    { $match: { score: { $gt: minScore } } },
  ];
}

module.exports = { buildSearchPipeline };
