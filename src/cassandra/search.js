const { connectToCassandra, getTableName } = require("./db");
const { vectorizeText } = require("./encoder");
const { buildSearchQuery } = require("./query");

// Cassandra's similarity_cosine is (1 + cosine) / 2, so 0.5 means unrelated and 1 means identical.
// Tuned for all-MiniLM-L6-v2 on the review dataset; see README "Search Quality".
const MIN_SIMILARITY = Number(process.env.CASSANDRA_MIN_SIMILARITY || 0.7);

async function searchReviews(text) {
  const client = await connectToCassandra();
  const queryVector = new Float32Array(await vectorizeText(text));
  const result = await client.execute(buildSearchQuery(getTableName()), [queryVector, queryVector], { prepare: true });
  return result.rows
    .filter((row) => row["similarity"] >= MIN_SIMILARITY)
    .map((row) => ({
      reviews_title: row["reviews_title"],
      reviews_text: row["reviews_text"],
      brand: row["brand"],
      similarity: row["similarity"],
    }));
}

module.exports = { searchReviews, MIN_SIMILARITY };
