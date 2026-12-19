const path = require("node:path");

function* readNews() {
  yield* require(path.join(__dirname, "../../data/newsData.json"));
}

module.exports = { readNews };
