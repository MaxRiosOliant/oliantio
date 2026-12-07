CREATE TABLE IF NOT EXISTS form_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  form text NOT NULL,
  name text,
  email text NOT NULL,
  email_domain text,
  company text,
  lead_need text,
  message text,
  page text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  category text NOT NULL,
  confidence numeric,
  reason text,
  model text,
  routed_to text,
  hubspot_ok boolean,
  autoreply_sent boolean NOT NULL DEFAULT false,
  ack_sent boolean NOT NULL DEFAULT false,
  consent boolean,
  CONSTRAINT form_submissions_category_check CHECK (
    category IN ('lead', 'vendor_pitch', 'job_seeker', 'spam')
  )
);

CREATE INDEX IF NOT EXISTS form_submissions_email_created_at_idx
  ON form_submissions (email, created_at);

CREATE INDEX IF NOT EXISTS form_submissions_category_created_at_idx
  ON form_submissions (category, created_at);
