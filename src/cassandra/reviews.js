const { TimeUuid } = require("./db");

// CSV row (Datafiniti "Consumer Reviews of Amazon Products") -> products table columns.
const COLUMNS = [
  "id",
  "asins",
  "brand",
  "categories",
  "colors",
  "dateAdded",
  "dateUpdated",
  "reviews_title",
  "reviews_text",
  "reviews_userCity",
  "reviews_userProvince",
  "reviews_username",
  "embedding",
];

const text = (value) => (value ? value : null);
const timestamp = (value) => (value ? new Date(value) : null);

// The embedded text combines title and body so searches match what the review actually says.
const { embeddingInput } = require("../reviews");

function toParams(row, embedding) {
  return [
    TimeUuid.now(),
    text(row["asins"]),
    text(row["brand"]),
    text(row["categories"]),
    text(row["colors"]),
    timestamp(row["dateAdded"]),
    timestamp(row["dateUpdated"]),
    text(row["reviews.title"]),
    text(row["reviews.text"]),
    text(row["reviews.userCity"]),
    text(row["reviews.userProvince"]),
    text(row["reviews.username"]),
    new Float32Array(embedding),
  ];
}

module.exports = { COLUMNS, embeddingInput, toParams };
