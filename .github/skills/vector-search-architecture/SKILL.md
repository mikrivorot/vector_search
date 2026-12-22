---
name: vector-search-architecture
description: Maintain the combined MongoDB and Cassandra reviews search API.
---

# Architecture

- Node 24, CommonJS; one API serves both backends; `src/` holds the implementations
  and `scripts/` holds entry points.
- Keep backend-specific code, scripts, migrations, and e2e tests in `mongodb/` and
  `cassandra/` folders; share only database-independent logic.
- `MONGO_URI` overrides Atlas SRV settings. Keep credentials private and TLS verification enabled.
- Use bge-base-en-v1.5: 768-dimensional vectors, title + review text for documents,
  instruction-prefixed queries, and a matching cosine vector index.
- Cassandra uses all-MiniLM-L6-v2, 384 dimensions and a cosine SAI index.
- Preserve `POST /search` as a MongoDB alias and keep both backend routes and OpenAPI in sync.
- Run `npm run lint` and `npm run format:check` after relevant changes.
