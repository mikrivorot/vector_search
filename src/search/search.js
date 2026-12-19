const { getCollection } = require("../db/mongo");
const { vectorizeText } = require("../embeddings/encoder");
const { buildSearchPipeline } = require("./pipeline");

async function searchDataset(dataset, text) {
  const collection = await getCollection(dataset);
  const queryVector = await vectorizeText(text);
  return collection.aggregate(buildSearchPipeline(dataset, queryVector)).toArray();
}

module.exports = { searchDataset };
