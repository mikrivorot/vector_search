const { runScript } = require("../src/run-script");
const { loadDataset } = require("../src/loaders/load-dataset");
const { readNews } = require("../src/loaders/news-source");

runScript("Error during data loading:", () => loadDataset("news", readNews()));
