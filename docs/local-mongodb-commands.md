# Local MongoDB Commands

Run MongoDB Atlas Local on its own, without this project's Compose file.

## Start Atlas Local

```sh
docker run -d --name mongo-atlas-local -p 27017:27017 \
  -e MONGODB_INITDB_ROOT_USERNAME=root \
  -e MONGODB_INITDB_ROOT_PASSWORD=root \
  mongodb/mongodb-atlas-local:latest
```

Use `root` / `root` only for local development.

## View Logs

```sh
docker logs mongo-atlas-local
```

## Connect with mongosh

```sh
docker exec -it mongo-atlas-local mongosh "mongodb://root:root@localhost:27017/?authSource=admin&directConnection=true"
```

To connect the app, set `MONGO_URI` to the same `mongodb://` address. See
[MongoDB vs. Atlas](mongodb-vs-atlas.md).
