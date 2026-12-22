CREATE CUSTOM INDEX IF NOT EXISTS ${TABLE}_embedding_ann
  ON ${KEYSPACE}.${TABLE} (embedding)
  USING 'StorageAttachedIndex'
  WITH OPTIONS = { 'similarity_function': 'cosine' };
