const { connectToCassandra, getTableName } = require("./db");
const { vectorizeText } = require("./encoder");
const { COLUMNS, embeddingInput, toParams } = require("./reviews");

async function loadReviews(rows) {
  const client = await connectToCassandra();
  const table = getTableName();
  const insert = `INSERT INTO ${table} (${COLUMNS.join(", ")}) VALUES (${COLUMNS.map(() => "?").join(", ")})`;
  let inserted = 0;
  let failed = 0;

  for await (const row of rows) {
    const source = embeddingInput(row);
    if (!source) {
      failed++;
      console.error(`Skipping row without title and text: ${row["id"]}`);
      continue;
    }
    try {
      const embedding = await vectorizeText(source);
      await client.execute(insert, toParams(row, embedding), { prepare: true });
      inserted++;
      if (inserted % 500 === 0) console.log(`Inserted ${inserted} reviews...`);
    } catch (error) {
      failed++;
      console.error(`Error inserting review ${row["id"]}:`, error.message);
    }
  }

  console.log(`Finished loading data into ${table}: ${inserted} inserted, ${failed} failed`);
  if (failed > 0) throw new Error(`${failed} reviews failed to load`);
}

module.exports = { loadReviews };
