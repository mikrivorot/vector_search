const { embeddingInput } = require("../reviews");

function toDocument(row, embedding) {
  return {
    asins: row["asins"] || null,
    brand: row["brand"] || null,
    categories: row["categories"] || null,
    reviews_title: row["reviews.title"] || null,
    reviews_text: row["reviews.text"] || null,
    reviews_rating: row["reviews.rating"] ? Number(row["reviews.rating"]) : null,
    reviews_username: row["reviews.username"] || null,
    embedding,
  };
}

// Atlas vectorSearchScore for cosine is (1 + cosine) / 2: 0.5 = unrelated, 1 = identical.
// minScore tuned for bge-base-en-v1.5 on this dataset; see README "Why these params".
const SEARCH = {
  limit: 3,
  numCandidates: 100,
  minScore: Number(process.env.MIN_SIMILARITY || 0.77),
  fields: ["reviews_title", "reviews_text", "brand"],
};

module.exports = { embeddingInput, toDocument, SEARCH };
