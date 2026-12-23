# Local setup 1: everyday use

Use this setup to develop and try the app. The API runs on your computer. Only the
databases run in Docker.

To check the Docker image, use [setup 2](local-docker-image.md). The setups have
separate databases. Both APIs use port 3000, so run one at a time.

## Start

You need Node.js 24 and Docker with Compose. Run from the repository root:

```sh
npm install
cp .env.example .env                 # skip if you already have .env
docker compose up -d --wait          # MongoDB :27018, Cassandra :9043, DbGate :3002
npm run migrate:mongodb              # MongoDB collection + index
npm run migrate:cassandra            # Cassandra keyspace, table + index
npm run load:mongodb:test            # 30 reviews included in the repository
npm run load:cassandra:test
npm start                            # API :3000
```

- Load the reviews only once. Loading again creates duplicates.
- The first load also downloads the models from Hugging Face.
- `.env.example` uses local Docker. For real Atlas, remove `MONGO_URI` and set the
  Atlas credentials.

## Try it

Open [Swagger](http://localhost:3000/api-docs), or run:

```sh
for db in mongodb cassandra; do
  curl -s -X POST "localhost:3000/search/$db" -H "Content-Type: application/json" \
    -d '{"text":"great tablet for kids"}'
  echo
done
```

You get up to three reviews, or a no-match message. Also try:

- `"recipe for chocolate cake"`: an off-topic query.
- `{}`: returns a 400 error.

`POST /search` does the same as `POST /search/mongodb`. MongoDB builds its index in
the background, so search may need a moment to start working.

The `/setup/...` endpoints are turned off here and return 503. Use the npm load
commands.

## Optional: load the full dataset

This is the largest CSV by file size in the
[Kaggle dataset](https://www.kaggle.com/datasets/datafiniti/consumer-reviews-of-amazon-products)
(CC BY-NC-SA 4.0). It has about 28,000 reviews. Skip the download if you already
have `data/full/products.csv`:

```sh
mkdir -p data/full
curl -fL 'https://www.kaggle.com/api/v1/datasets/download/datafiniti/consumer-reviews-of-amazon-products?fileName=Datafiniti_Amazon_Consumer_Reviews_of_Amazon_Products_May19.csv' -o data/full/reviews.zip
unzip -n data/full/reviews.zip -d data/full
mv -n data/full/Datafiniti_Amazon_Consumer_Reviews_of_Amazon_Products_May19.csv data/full/products.csv
```

Git ignores `data/full/`.

Then load it. This can take a long time. It adds to the reviews you already have:

```sh
npm run load:mongodb
npm run load:cassandra
```

## Stop or delete data

| Command                   | Result                              |
| ------------------------- | ----------------------------------- |
| `docker compose down`     | Stops the databases, keeps the data |
| `docker compose down -v`  | **Deletes all data**                |
| `npm run clean:mongodb`   | **Deletes MongoDB data and index**  |
| `npm run clean:cassandra` | **Deletes Cassandra data**          |

DbGate is pinned to an exact image version. Update it by hand when needed.
