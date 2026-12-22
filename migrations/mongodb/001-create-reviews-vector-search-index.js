const { runScript } = require("../../src/mongodb/run-script");
const { ensureCollection } = require("../../src/mongodb/db/mongo");
const { ensureVectorIndex } = require("../../src/mongodb/db/vector-index");

runScript("Error creating vector search index:", async () => ensureVectorIndex(await ensureCollection()));
