const { getDataset } = require("../datasets");
const { getCollection } = require("../db/mongo");
const { vectorizeText } = require("../embeddings/encoder");

async function loadDataset(dataset, items) {
  const { embedField, labelField, toDocument } = getDataset(dataset);
  const collection = await getCollection(dataset);
  for await (const item of items) {
    const label = item[labelField];
    const description_vector = await vectorizeText(item[embedField]);
    if (description_vector && description_vector.length > 0) {
      await collection.insertOne(toDocument(item, description_vector));
      console.log("Vectorized data stored in MongoDB Atlas for:", label);
    } else {
      console.log("No vectors were generated for:", label);
    }
  }
}

module.exports = { loadDataset };
