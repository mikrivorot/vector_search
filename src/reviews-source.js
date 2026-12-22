const fs = require("node:fs");
const csv = require("csv-parser");

// A generator so the file is opened only when iteration starts (after connecting).
async function* readReviews(csvPath) {
  const input = fs.createReadStream(csvPath);
  const parser = input.pipe(csv());
  input.on("error", (error) => parser.destroy(error));
  yield* parser;
}

module.exports = { readReviews };
