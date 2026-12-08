const fs = require("node:fs");
const path = require("node:path");
const csv = require("csv-parser");
const {
  vectorizeText,
  connectToMongoDB,
  closeMongoDBConnection,
  getMongoConfig,
} = require("./util");

async function loadVectorizedData() {
  try {
    const db = await connectToMongoDB("books");
    const collection = db.collection(getMongoConfig("books").collection);
    const input = fs.createReadStream(path.join(__dirname, "data/books-summary.csv"));
    const parser = input.pipe(csv());
    input.on("error", (error) => parser.destroy(error));

    for await (const book of parser) {
      const description_vector = await vectorizeText(book.summaries);
      if (description_vector && description_vector.length > 0) {
        await collection.insertOne({
          id: book.id,
          book_name: book.book_name,
          summaries: book.summaries,
          categories: book.categories,
          description_vector,
        });
        console.log("Vectorized data stored in MongoDB Atlas for:", book.book_name);
      } else {
        console.log("No vectors were generated for:", book.book_name);
      }
    }
  } catch (error) {
    console.error("Error during data loading:", error);
    process.exitCode = 1;
  } finally {
    await closeMongoDBConnection();
  }
}

if (require.main === module) {
  loadVectorizedData();
}

module.exports = loadVectorizedData;
