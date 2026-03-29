-- Newsletter subscribers (GDPR-compliant double opt-in)
CREATE TABLE newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL UNIQUE,
  confirmed BOOLEAN NOT NULL DEFAULT false,
  confirmation_token TEXT UNIQUE,
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ,
  unsubscribed_at TIMESTAMPTZ,
  gdpr_consent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_newsletter_active ON newsletter_subscribers(confirmed)
  WHERE confirmed = true AND unsubscribed_at IS NULL;

-- pgvector cosine similarity function for Tier 3 semantic deduplication.
-- Requires vector extension (enabled in migration 1) and embedding column populated.
CREATE OR REPLACE FUNCTION find_similar_events(
  target_event_id UUID,
  threshold FLOAT DEFAULT 0.92,
  max_results INTEGER DEFAULT 10
)
RETURNS TABLE(id UUID, similarity FLOAT)
LANGUAGE SQL
STABLE
AS $$
  SELECT
    ce2.id,
    (1 - (ce1.embedding <=> ce2.embedding))::FLOAT AS similarity
  FROM canonical_events ce1
  CROSS JOIN canonical_events ce2
  WHERE ce1.id = target_event_id
    AND ce2.id != target_event_id
    AND ce1.embedding IS NOT NULL
    AND ce2.embedding IS NOT NULL
    AND ce2.status = 'published'
    AND (1 - (ce1.embedding <=> ce2.embedding)) >= threshold
  ORDER BY similarity DESC
  LIMIT max_results;
$$;

-- HNSW index for fast ANN search on embeddings (much faster than exact scan at scale)
CREATE INDEX idx_canonical_events_embedding ON canonical_events
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);
