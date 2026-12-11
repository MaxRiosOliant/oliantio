ALTER TABLE form_submissions
  DROP CONSTRAINT IF EXISTS form_submissions_category_check;

ALTER TABLE form_submissions
  ADD CONSTRAINT form_submissions_category_check CHECK (
    category IN ('lead', 'vendor_pitch', 'job_seeker', 'spam', 'honeypot', 'blocked')
  );

ALTER TABLE form_submissions
  ADD COLUMN IF NOT EXISTS digest_sent_at timestamptz;

CREATE INDEX IF NOT EXISTS form_submissions_honeypot_unsent_idx
  ON form_submissions (created_at)
  WHERE category = 'honeypot' AND digest_sent_at IS NULL;

CREATE TABLE IF NOT EXISTS form_blocklist (
  value text NOT NULL,
  type text NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (value, type),
  CONSTRAINT form_blocklist_type_check CHECK (type IN ('email', 'domain', 'pattern')),
  CONSTRAINT form_blocklist_value_check CHECK (length(btrim(value)) > 0)
);

INSERT INTO form_blocklist (value, type, note)
VALUES (
  'v.an.ess.a.drj.ij.n.i.zhs.t.ephe.n.s@gmail.com',
  'email',
  'Known spam submission'
)
ON CONFLICT (value, type) DO NOTHING;
