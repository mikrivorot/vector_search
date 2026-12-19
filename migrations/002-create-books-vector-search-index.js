const { runScript } = require("../src/run-script");
const { getCollection } = require("../src/db/mongo");
const { ensureVectorIndex } = require("../src/db/vector-index");

runScript("Error creating vector search index:", async () => ensureVectorIndex(await getCollection("books")));
