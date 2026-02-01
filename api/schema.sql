CREATE TABLE IF NOT EXISTS tickets (
  id UUID PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL,
  input_text TEXT NOT NULL,
  result_json JSONB
);