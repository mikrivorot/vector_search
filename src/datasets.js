const DATASETS = {
  news: {
    collectionEnv: "NEWS_MONGO_COLLECTION",
    embedField: "short_description",
    labelField: "headline",
    toDocument: (item, description_vector) => ({
      link: item.link,
      headline: item.headline,
      category: item.category,
      short_description: item.short_description,
      authors: item.authors,
      date: item.date,
      description_vector,
    }),
    search: { numCandidates: 100, minScore: 0.4, fields: ["link", "headline"] },
  },
  books: {
    collectionEnv: "BOOKS_MONGO_COLLECTION",
    embedField: "summaries",
    labelField: "book_name",
    toDocument: (item, description_vector) => ({
      id: item.id,
      book_name: item.book_name,
      summaries: item.summaries,
      categories: item.categories,
      description_vector,
    }),
    search: { numCandidates: 5, minScore: 0.1, fields: ["book_name", "summaries"] },
  },
};

const DATASET_NAMES = Object.keys(DATASETS);

function getDataset(name) {
  if (!Object.hasOwn(DATASETS, name)) {
    throw new Error(`Unknown dataset: ${name}`);
  }
  return DATASETS[name];
}

module.exports = { DATASET_NAMES, getDataset };
