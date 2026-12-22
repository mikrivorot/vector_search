CREATE TABLE IF NOT EXISTS ${KEYSPACE}.${TABLE} (
  id                   uuid PRIMARY KEY,
  asins                text,
  brand                text,
  categories           text,
  colors               text,
  dateAdded            timestamp,
  dateUpdated          timestamp,
  reviews_title        text,
  reviews_text         text,
  reviews_userCity     text,
  reviews_userProvince text,
  reviews_username     text,
  -- all-MiniLM-L6-v2 embedding of "<reviews.title>. <reviews.text>"
  embedding            vector<float, 384>
);
