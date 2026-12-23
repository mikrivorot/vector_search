# Local setup 2: test the Docker image

This setup is optional. Use it to check the image before you deploy, for example
after changing the `Dockerfile`. The API and databases all run in Docker, as on
the Scaleway VM. Nothing is sent to Scaleway.

For everyday work, use [setup 1](local-app.md).

The databases here are separate from setup 1 and not reachable from your computer.
That is why the load commands run inside the container.

## Build and start

Before you start:

- Start Docker. Compose is required.
- Free port 3000.
- Have several GB of free memory and disk space.
- Use a trusted network: the API has no login and other devices can reach it.

Run all commands from the repository root:

```sh
docker build --platform linux/amd64 -t vector-search:local .
export APP_IMAGE=vector-search:local
docker compose -p vector-search-local -f deploy/docker-compose.yml up -d --wait --wait-timeout 300
```

The first start can take several minutes. Migrations run automatically. The
databases start empty and keep their data between restarts.

`linux/amd64` matches the Scaleway VM. It can be slower on Apple Silicon.

Open [Swagger](http://localhost:3000/api-docs), or check the API with:

```sh
curl -f http://localhost:3000/openapi.json
```

## Copy the models, if needed

The first load downloads the models from Hugging Face. Skip this section unless it
fails with `unable to get local issuer certificate`. That error means the container
does not trust a certificate that your computer does.

To fix it, copy the models from your computer once:

```sh
docker compose -p vector-search-local -f deploy/docker-compose.yml cp node_modules/@huggingface/transformers/.cache/Xenova api:/app/node_modules/@huggingface/transformers/.cache/
docker compose -p vector-search-local -f deploy/docker-compose.yml exec -T -u root api chown -R node:node /app/node_modules/@huggingface/transformers/.cache/Xenova
```

If the source folder is missing, run the load commands from
[setup 1](local-app.md#start) first. They download both models.

The copy stays until you run `down -v`. TLS checks stay on.

## Load 30 reviews and search

Load the sample reviews once. Loading again creates duplicates.

```sh
docker compose -p vector-search-local -f deploy/docker-compose.yml cp data/test/products.csv api:/tmp/products.csv
docker compose -p vector-search-local -f deploy/docker-compose.yml exec -T api node scripts/mongodb/load.js /tmp/products.csv
docker compose -p vector-search-local -f deploy/docker-compose.yml exec -T api node scripts/cassandra/load.js /tmp/products.csv
```

Then search in Swagger, or run:

```sh
curl -X POST http://localhost:3000/search/mongodb \
  -H 'Content-Type: application/json' -d '{"text":"great tablet for kids"}'
curl -X POST http://localhost:3000/search/cassandra \
  -H 'Content-Type: application/json' -d '{"text":"great tablet for kids"}'
```

MongoDB results can take a moment to appear.

## Test the setup endpoints

These endpoints download and load the full Kaggle CSV. The database must be empty,
so use them **instead of** loading the 30 reviews.

1. In Swagger, call `POST /setup/mongodb` or `POST /setup/cassandra`.
2. Copy the returned `id`.
3. Check progress with `GET /setup/{database}/{taskId}`.

Only one setup runs at a time. If the Kaggle download fails with the certificate
error, copying the models does not help. Use the 30 reviews instead.

## Inspect or stop

In a new terminal, first run `export APP_IMAGE=vector-search:local` again.

```sh
docker compose -p vector-search-local -f deploy/docker-compose.yml ps
docker compose -p vector-search-local -f deploy/docker-compose.yml logs
docker compose -p vector-search-local -f deploy/docker-compose.yml down
```

`down` keeps the data and models. **`down -v` deletes them.** The image stays on
your computer in both cases.
