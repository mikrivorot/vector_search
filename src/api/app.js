const express = require("express");
const swaggerUi = require("swagger-ui-express");
const openapi = require("./openapi");
const { createSearchHandler } = require("./search-handler");

const app = express();
app.use(express.json());
app.get("/openapi.json", (req, res) => res.json(openapi));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openapi));

app.post("/search", createSearchHandler("news"));
app.post("/search/news", createSearchHandler("news"));
app.post("/search/books", createSearchHandler("books"));

module.exports = app;
