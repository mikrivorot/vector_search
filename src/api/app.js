const express = require("express");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./openapi");
const { mongoHandler, cassandraHandler } = require("./search-handler");
const setup = require("./setup");

const app = express();
app.use(express.json());
app.get("/openapi.json", (req, res) => res.json(openapi));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.post("/search", mongoHandler);
app.post("/search/mongodb", mongoHandler);
app.post("/search/cassandra", cassandraHandler);
app.post("/setup/:backend", setup.start);
app.get("/setup/:backend/:taskId", setup.status);

module.exports = app;
