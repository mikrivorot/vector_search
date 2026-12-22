const { getCollection } = require("../db/mongo");
const { vectorizeQuery } = require("../embeddings/encoder");
const { buildSearchPipeline } = require("./pipeline");

async function searchReviews(text) {
  const collection = await getCollection();
  const queryVector = await vectorizeQuery(text);
  return collection.aggregate(buildSearchPipeline(queryVector)).toArray();
}

module.exports = { searchReviews };
