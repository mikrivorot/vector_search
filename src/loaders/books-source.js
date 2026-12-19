const fs = require("node:fs");
const path = require("node:path");
const csv = require("csv-parser");

// A generator so the file is opened only when iteration starts (after connecting).
async function* readBooks() {
  const input = fs.createReadStream(path.join(__dirname, "../../data/books-summary.csv"));
  const parser = input.pipe(csv());
  input.on("error", (error) => parser.destroy(error));
  yield* parser;
}

module.exports = { readBooks };
