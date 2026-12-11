import { neon } from "@neondatabase/serverless"

import { emailDomain, safeError } from "../forms/redact.ts"

export const AUTOREPLY_PER_EMAIL = 1
export const AUTOREPLY_PER_HOUR = 30
export const RETENTION_SPAM_DAYS = 90
export const RETENTION_DAYS = 730

export const SUBMISSION_CATEGORIES = [
  "lead",
  "vendor_pitch",
  "job_seeker",
  "spam",
  "honeypot",
  "blocked",
] as const

export type SubmissionCategory = (typeof SUBMISSION_CATEGORIES)[number]

export type SubmissionForm = "contact" | "schedule" | "newsletter" | "oliant_ai_access"

/** Spam-like rows use the short retention window. */
export const SHORT_RETENTION_CATEGORIES = ["spam", "honeypot", "blocked"] as const

export type NewSubmission = {
  form: SubmissionForm
  name: string
  email: string
  company: string | null
  leadNeed: string | null
  message: string
  page: string | null
  utmSource: string | null
  utmMedium: string | null
  utmCampaign: string | null
  category: SubmissionCategory
  confidence: number | null
  reason: string
  model: string | null
  consent: boolean | null
}

export type HoneypotDigestRow = {
  createdAt: string
  form: string
  name: string
  email: string
}

export type ClaimedHoneypots = {
  claimedAt: string
  rows: HoneypotDigestRow[]
}

export type SubmissionPatch = {
  routedTo: string
  hubspotOk: boolean
  autoreplySent: boolean
  ackSent: boolean
  error: string | null
}

export type SaveResult = { ok: true; id: string } | { ok: false }

function blankToNull(value: string) {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function databaseUrl(value = process.env.DATABASE_URL) {
  return value?.trim() ?? ""
}

function countOf(rows: Record<string, unknown>[]) {
  const value = rows[0]?.n
  const count = typeof value === "number" ? value : Number(value)
  return Number.isFinite(count) ? count : 0
}

export function positiveDays(value: string | undefined, fallback: number) {
  const raw = value?.trim() ?? ""
  if (!raw) return fallback
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 3650) return fallback
  return parsed
}

export function retentionWindows(env: NodeJS.ProcessEnv = process.env) {
  return {
    spamDays: positiveDays(env.TRIAGE_RETENTION_SPAM_DAYS, RETENTION_SPAM_DAYS),
    days: positiveDays(env.TRIAGE_RETENTION_DAYS, RETENTION_DAYS),
  }
}

export function retentionCutoff(days: number, now = Date.now()) {
  return new Date(now - days * 24 * 60 * 60 * 1000).toISOString()
}

export function cronAuthorized(request: Request, env: NodeJS.ProcessEnv = process.env) {
  const secret = env.CRON_SECRET?.trim() ?? ""
  if (!secret) return false
  return request.headers.get("authorization") === `Bearer ${secret}`
}

export async function insertSubmission(row: NewSubmission, url = databaseUrl()): Promise<SaveResult> {
  if (!url) {
    console.error("form store failed DATABASE_URL is missing")
    return { ok: false }
  }
  const id = crypto.randomUUID()
  try {
    const sql = neon(url)
    await sql`
      INSERT INTO form_submissions (
        id, form, name, email, email_domain, company, lead_need, message, page,
        utm_source, utm_medium, utm_campaign, category, confidence, reason, model,
        consent
      ) VALUES (
        ${id}::uuid,
        ${row.form},
        ${blankToNull(row.name)},
        ${row.email.trim()},
        ${emailDomain(row.email)},
        ${row.company ? blankToNull(row.company) : null},
        ${row.leadNeed ? blankToNull(row.leadNeed) : null},
        ${row.message},
        ${row.page ? blankToNull(row.page) : null},
        ${row.utmSource ? blankToNull(row.utmSource) : null},
        ${row.utmMedium ? blankToNull(row.utmMedium) : null},
        ${row.utmCampaign ? blankToNull(row.utmCampaign) : null},
        ${row.category},
        ${row.confidence},
        ${row.reason},
        ${row.model},
        ${row.consent}
      )
    `
    return { ok: true, id }
  } catch (error) {
    console.error(`form store failed ${safeError(error)}`)
    return { ok: false }
  }
}

export async function updateSubmission(id: string, patch: SubmissionPatch, url = databaseUrl()) {
  if (!url) return
  try {
    const sql = neon(url)
    await sql`
      UPDATE form_submissions
      SET routed_to = ${patch.routedTo},
          hubspot_ok = ${patch.hubspotOk},
          autoreply_sent = ${patch.autoreplySent},
          ack_sent = ${patch.ackSent},
          error = ${patch.error}
      WHERE id = ${id}::uuid
    `
  } catch (error) {
    console.error(`form store failed ${safeError(error)}`)
  }
}

export async function autoreplyAllowed(
  email: string,
  url = databaseUrl(),
): Promise<"allow" | "skip" | "unavailable"> {
  if (!url) return "unavailable"
  try {
    const sql = neon(url)
    const byEmail = await sql`
      SELECT count(*)::int AS n
      FROM form_submissions
      WHERE autoreply_sent = true
        AND lower(email) = lower(${email})
        AND created_at > now() - interval '30 days'
    `
    if (countOf(byEmail) >= AUTOREPLY_PER_EMAIL) return "skip"
    const byHour = await sql`
      SELECT count(*)::int AS n
      FROM form_submissions
      WHERE autoreply_sent = true
        AND created_at > now() - interval '1 hour'
    `
    if (countOf(byHour) >= AUTOREPLY_PER_HOUR) return "skip"
    return "allow"
  } catch (error) {
    console.error(`form store failed ${safeError(error)}`)
    return "unavailable"
  }
}

export async function deleteExpiredSubmissions(env: NodeJS.ProcessEnv = process.env, now = Date.now()) {
  const url = databaseUrl(env.DATABASE_URL)
  if (!url) throw new Error("DATABASE_URL is missing")
  const windows = retentionWindows(env)
  const sql = neon(url)
  const spamCutoff = retentionCutoff(windows.spamDays, now)
  const otherCutoff = retentionCutoff(windows.days, now)
  const spam = await sql`
    DELETE FROM form_submissions
    WHERE category IN ('spam', 'honeypot', 'blocked') AND created_at < ${spamCutoff}::timestamptz
    RETURNING id
  `
  const rest = await sql`
    DELETE FROM form_submissions
    WHERE category NOT IN ('spam', 'honeypot', 'blocked') AND created_at < ${otherCutoff}::timestamptz
    RETURNING id
  `
  return { spamDeleted: spam.length, deleted: rest.length }
}

export async function claimHoneypotDigest(cutoff: Date, now = Date.now(), url = databaseUrl()): Promise<ClaimedHoneypots> {
  if (!url) throw new Error("DATABASE_URL is missing")
  const claimedAt = new Date(now).toISOString()
  const sql = neon(url)
  const rows = await sql`
    UPDATE form_submissions
    SET digest_sent_at = ${claimedAt}::timestamptz
    WHERE category = 'honeypot'
      AND digest_sent_at IS NULL
      AND created_at < ${cutoff.toISOString()}::timestamptz
    RETURNING created_at, form, name, email
  `
  const mapped = rows.map((row) => digestRow(row as Record<string, unknown>))
  mapped.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  return { claimedAt: mapped.length > 0 ? claimedAt : "", rows: mapped }
}

export async function releaseHoneypotDigest(claimedAt: string, url = databaseUrl()) {
  if (!claimedAt) return
  if (!url) throw new Error("DATABASE_URL is missing")
  const sql = neon(url)
  await sql`
    UPDATE form_submissions
    SET digest_sent_at = NULL
    WHERE category = 'honeypot'
      AND digest_sent_at = ${claimedAt}::timestamptz
  `
}

function digestRow(row: Record<string, unknown>): HoneypotDigestRow {
  return {
    createdAt: instant(row.created_at),
    form: text(row.form),
    name: text(row.name),
    email: text(row.email),
  }
}

function text(value: unknown) {
  return typeof value === "string" ? value : ""
}

function instant(value: unknown) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString()
  if (typeof value === "string") {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) return parsed.toISOString()
    return value
  }
  return ""
}

export async function deleteSubmissionsByEmail(email: string, url = databaseUrl()) {
  if (!url) throw new Error("DATABASE_URL is missing")
  const sql = neon(url)
  const rows = await sql`
    DELETE FROM form_submissions
    WHERE lower(email) = lower(${email})
    RETURNING id
  `
  return rows.length
}
