const { runScript } = require("../src/run-script");
const { loadDataset } = require("../src/loaders/load-dataset");
const { readBooks } = require("../src/loaders/books-source");

runScript("Error during data loading:", () => loadDataset("books", readBooks()));
