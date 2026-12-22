function embeddingInput(row) {
  return [row["reviews.title"], row["reviews.text"]].filter(Boolean).join(". ");
}

module.exports = { embeddingInput };
