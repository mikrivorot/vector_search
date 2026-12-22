const LIMIT = 3;

// Order by cosine similarity to the query (ANN via the SAI vector index).
function buildSearchQuery(table) {
  return `SELECT reviews_title, reviews_text, brand, similarity_cosine(embedding, ?) AS similarity FROM ${table} ORDER BY embedding ANN OF ? LIMIT ${LIMIT}`;
}

module.exports = { buildSearchQuery, LIMIT };
