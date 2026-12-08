const newsArray = require("./data/newsData.json");
const {
  vectorizeText,
  connectToMongoDB,
  closeMongoDBConnection,
  getMongoConfig,
} = require("./util");

async function loadVectorizedData() {
  try {
    const db = await connectToMongoDB();
    const collection = db.collection(getMongoConfig("news").collection);
    for (const newsItem of newsArray) {
      const text = newsItem.short_description;

      // Embed short descriptions; split long article text into chunks first.
      const description_vector = await vectorizeText(text);

      if (description_vector && description_vector.length > 0) {
        // insert the vectorized data into the MongoDB collection
        await collection.insertOne({
          link: newsItem.link,
          headline: newsItem.headline,
          category: newsItem.category,
          short_description: newsItem.short_description,
          authors: newsItem.authors,
          date: newsItem.date,
          description_vector: description_vector,
        });
        console.log("Vectorized data stored in MongoDB Atlas for:", newsItem.headline);
      } else {
        console.log("No vectors were generated for:", newsItem.headline);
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
