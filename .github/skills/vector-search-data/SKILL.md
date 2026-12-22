---
name: vector-search-data
description: Maintain review loading, vector indexes, and scoped cleanup for both databases.
---

# Data constraints

- Load `data/full/products.csv` or `data/test/products.csv`; repeated loads insert duplicates.
- Keep each `embedding` index dimension and cosine metric aligned with its model.
  MongoDB index builds are asynchronous; existing indexes are not updated automatically.
- `npm run clean:mongodb` and `npm run clean:cassandra` immediately delete data.
  MongoDB cleanup also deletes the index. Never run them merely to validate changes.
- Cassandra schema changes use versioned migrations, not application startup.
- Run `npm run lint` and `npm run format:check` after relevant changes.
