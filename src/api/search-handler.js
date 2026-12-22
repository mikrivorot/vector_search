const { searchReviews: searchMongo } = require("../mongodb/search/search");
const { searchReviews: searchCassandra } = require("../cassandra/search");

function createSearchHandler(searchReviews) {
  return async (req, res) => {
    const text = req.body?.text;
    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).send({ error: "Text is required" });
    }

    try {
      const matches = await searchReviews(text);
      if (matches.length > 0) {
        res.status(200).send(matches);
      } else {
        res.status(200).send({ message: "No similar reviews found." });
      }
    } catch (error) {
      console.error("Error searching reviews:", error);
      res.status(500).send({ error: "Internal server error" });
    }
  };
}

module.exports = {
  mongoHandler: createSearchHandler(searchMongo),
  cassandraHandler: createSearchHandler(searchCassandra),
};
