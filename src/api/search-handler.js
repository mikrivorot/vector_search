const { searchDataset } = require("../search/search");

function createSearchHandler(dataset) {
  return async (req, res) => {
    const text = req.body?.text;
    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).send({ error: "Text is required" });
    }

    try {
      res.status(200).send(await searchDataset(dataset, text));
    } catch (error) {
      console.error(`Error searching ${dataset}:`, error);
      res.status(500).send({ error: "Internal server error" });
    }
  };
}

module.exports = { createSearchHandler };
