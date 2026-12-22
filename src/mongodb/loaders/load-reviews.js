const { getCollection } = require("../db/mongo");
const { vectorizeText } = require("../embeddings/encoder");
const { embeddingInput, toDocument } = require("../reviews");

const BATCH_SIZE = 200;

async function loadReviews(rows) {
  const collection = await getCollection();
  let batch = [];
  let inserted = 0;
  let skipped = 0;

  async function flush() {
    if (!batch.length) return;
    await collection.insertMany(batch, { ordered: false });
    inserted += batch.length;
    batch = [];
    console.log(`Inserted ${inserted} reviews...`);
  }

  for await (const row of rows) {
    const source = embeddingInput(row);
    if (!source) {
      skipped++;
      continue;
    }
    batch.push(toDocument(row, await vectorizeText(source)));
    if (batch.length >= BATCH_SIZE) await flush();
  }
  await flush();
  console.log(`Finished loading ${collection.namespace}: ${inserted} inserted, ${skipped} skipped (no title/text)`);
  return inserted;
}

module.exports = { loadReviews };
