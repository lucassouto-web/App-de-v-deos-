CREATE TABLE oauth_attempts (
  owner text NOT NULL,
  network text NOT NULL,
  state_hash text NOT NULL,
  verifier text NOT NULL,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (owner, network)
);

CREATE TABLE social_accounts (
  owner text NOT NULL,
  network text NOT NULL,
  connection_id uuid NOT NULL,
  sealed text NOT NULL,
  PRIMARY KEY (owner, network)
);

CREATE TABLE videos (
  owner text NOT NULL,
  id uuid NOT NULL,
  filename text NOT NULL,
  mime text NOT NULL,
  size integer NOT NULL CHECK (size BETWEEN 1 AND 67108864),
  received integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '24 hours',
  PRIMARY KEY (owner, id)
);
CREATE TABLE video_parts (
  owner text NOT NULL,
  video_id uuid NOT NULL,
  position integer NOT NULL,
  bytes bytea NOT NULL,
  PRIMARY KEY (owner, video_id, position),
  FOREIGN KEY (owner, video_id) REFERENCES videos(owner,id) ON DELETE CASCADE
);

CREATE TABLE publications (
  owner text NOT NULL,
  id uuid NOT NULL,
  video_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  due_at timestamptz NOT NULL,
  locked_at timestamptz,
  details jsonb NOT NULL,
  options jsonb NOT NULL,
  PRIMARY KEY (owner, id),
  UNIQUE (owner,video_id)
);
CREATE INDEX jobs_due ON publications(owner,due_at)
  WHERE details->>'status' IN ('pending','scheduled','processing');
