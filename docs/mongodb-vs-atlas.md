# MongoDB vs. Atlas

MongoDB is the database. Atlas is MongoDB's managed cloud service.

| Deployment           | Vector Search                           |
| -------------------- | --------------------------------------- |
| MongoDB Atlas        | On supported cluster versions and tiers |
| Self-managed MongoDB | From version 8.0.0                      |
| Atlas Local          | Included                                |

The index and the `$vectorSearch` query are essentially the same everywhere. Atlas
runs the search service for you. If you host MongoDB yourself, you set it up. Check the
[MongoDB documentation](https://www.mongodb.com/docs/vector-search/) for current
requirements.

This project connects in [mongo.js](../src/mongodb/db/mongo.js). It uses `MONGO_URI`
if set, otherwise the Atlas settings. See
[Local MongoDB Commands](local-mongodb-commands.md).
