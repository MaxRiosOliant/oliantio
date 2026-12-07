ALTER TABLE form_submissions
  ADD COLUMN IF NOT EXISTS error text;
