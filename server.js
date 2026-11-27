const express = require('express');
const { vectorizeText, connectToMongoDB, closeMongoDBConnection, MONGO_COLLECTION } = require('./util');

const app = express();
app.use(express.json());

app.post('/search', async (req, res) => {
    const text = req.body.text;
    if (!text) {
        return res.status(400).send({ error: 'Text is required' });
    }

    try {
        const db = await connectToMongoDB();
        const collection = db.collection(MONGO_COLLECTION);
        const query = await vectorizeText(text);

        const agg = [
            {
                '$vectorSearch': {
                    'index': 'description_vector_index',
                    'path': 'description_vector',
                    'queryVector': query,
                    // Search a wider ANN candidate pool; limit sets returned results.
                    'numCandidates': 100,
                    'limit': 5
                }
            },
            {
                '$project': {
                    '_id': 0,
                    'link': 1,
                    'headline': 1,
                    'score': {
                        '$meta': 'vectorSearchScore'
                    }
                }
            },
            {
                // Filter out low-scoring semantic matches.
                '$match': {
                    'score': { '$gt': 0.4 }
                }
            }
        ];
        const results = await collection.aggregate(agg).toArray();
        res.status(200).send(results);
    } catch (error) {
        console.error('Error', error);
        res.status(500).send({ error: 'Internal server error' });
    } finally {
        await closeMongoDBConnection();
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
