# MongoDB vs. Atlas

MongoDB is the database software; MongoDB Atlas is MongoDB's managed cloud service. Vector Search is available in supported Atlas deployments and in self-managed MongoDB deployments that meet the version requirements.

| Deployment           | Vector Search availability                               |
| -------------------- | -------------------------------------------------------- |
| MongoDB Atlas        | Available on supported Atlas cluster versions and tiers. |
| Self-managed MongoDB | Available starting with MongoDB 8.0.0.                   |
| Atlas Local          | Available through MongoDB's local Atlas deployment.      |

The Vector Search index definition and `$vectorSearch` query are conceptually the same. Atlas manages the search service for you; a self-managed deployment needs Vector Search support configured and running. Check the [MongoDB Vector Search documentation](https://www.mongodb.com/docs/vector-search/) for current deployment requirements.

This project's `src/db/mongo.js` currently builds an Atlas `mongodb+srv://` URI. The local Docker commands in [Local MongoDB Commands](local-mongodb-commands.md) start Atlas Local, but the current connection helper will need a standard `mongodb://` URI to connect to it.
