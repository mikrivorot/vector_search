# Local MongoDB Commands

These commands start MongoDB Atlas Local in Docker, view its logs, and open a `mongosh` session.

## Start Atlas Local

```sh
docker run -d --name mongo-atlas-local -p 27017:27017 \
  -e MONGODB_INITDB_ROOT_USERNAME=root \
  -e MONGODB_INITDB_ROOT_PASSWORD=root \
  mongodb/mongodb-atlas-local:latest
```

The `root` / `root` credentials are for local development only. Do not reuse them outside a disposable local environment.

## View Logs

```sh
docker logs mongo-atlas-local
```

## Connect with mongosh

```sh
docker exec -it mongo-atlas-local mongosh "mongodb://root:root@localhost:27017/?authSource=admin&directConnection=true"
```

Set `MONGO_URI` to the local `mongodb://` URI to connect; `src/mongodb/db/mongo.js` also supports Atlas SRV settings. See [MongoDB vs. Atlas](mongodb-vs-atlas.md).
