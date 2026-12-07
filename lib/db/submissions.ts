import { neon } from "@neondatabase/serverless"

import { emailDomain, safeError } from "../forms/redact.ts"
import { TRIAGE_CATEGORIES, type TriageCategory } from "../triage.ts"

export const AUTOREPLY_PER_EMAIL = 1
export const AUTOREPLY_PER_HOUR = 30
export const RETENTION_SPAM_DAYS = 90
export const RETENTION_DAYS = 730

export type NewSubmission = {
  form: "contact" | "schedule"
  name: string
  email: string
  company: string | null
  leadNeed: string | null
  message: string
  page: string | null
  utmSource: string | null
  utmMedium: string | null
  utmCampaign: string | null
  category: TriageCategory
  confidence: number | null
  reason: string
  model: string | null
  consent: boolean | null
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
    WHERE category = 'spam' AND created_at < ${spamCutoff}::timestamptz
    RETURNING id
  `
  const rest = await sql`
    DELETE FROM form_submissions
    WHERE category <> 'spam' AND created_at < ${otherCutoff}::timestamptz
    RETURNING id
  `
  return { spamDeleted: spam.length, deleted: rest.length }
}

export function databaseHost(url: string) {
  try {
    const parsed = new URL(url)
    if (!parsed.hostname) return ""
    return parsed.host
  } catch {
    return ""
  }
}

export type SubmissionListItem = {
  created_at: string
  form: string
  category: string
  confidence: number | null
  routed_to: string | null
  hubspot_ok: boolean | null
  autoreply_sent: boolean
  ack_sent: boolean
  email_domain: string | null
  error: string | null
}

function textOrEmpty(value: unknown) {
  return typeof value === "string" ? value : ""
}

function textOrNull(value: unknown) {
  return typeof value === "string" ? value : null
}

function booleanOrNull(value: unknown) {
  if (typeof value === "boolean") return value
  return null
}

function confidenceOf(value: unknown) {
  if (value === null || value === undefined || value === "") return null
  const number = typeof value === "number" ? value : Number(value)
  return Number.isFinite(number) ? number : null
}

function createdAtOf(value: unknown) {
  if (value instanceof Date) return value.toISOString()
  return typeof value === "string" ? value : ""
}

/** Fields safe to return from the admin list. Names, addresses, and messages stay out. */
export function publicSubmission(row: Record<string, unknown>): SubmissionListItem {
  return {
    created_at: createdAtOf(row.created_at),
    form: textOrEmpty(row.form),
    category: textOrEmpty(row.category),
    confidence: confidenceOf(row.confidence),
    routed_to: textOrNull(row.routed_to),
    hubspot_ok: booleanOrNull(row.hubspot_ok),
    autoreply_sent: row.autoreply_sent === true,
    ack_sent: row.ack_sent === true,
    email_domain: textOrNull(row.email_domain),
    error: textOrNull(row.error),
  }
}

export async function submissionReport(url = databaseUrl()) {
  const host = databaseHost(url)
  if (!url || !host) throw new Error("DATABASE_URL is missing")
  const sql = neon(url)
  const counts = await sql`
    SELECT category, count(*)::int AS n
    FROM form_submissions
    WHERE created_at > now() - interval '30 days'
    GROUP BY category
  `
  const recent = await sql`
    SELECT created_at, form, category, confidence, routed_to, hubspot_ok,
           autoreply_sent, ack_sent, email_domain, error
    FROM form_submissions
    ORDER BY created_at DESC
    LIMIT 10
  `
  const countsByCategory: Record<string, number> = {}
  for (const category of TRIAGE_CATEGORIES) countsByCategory[category] = 0
  for (const row of counts) {
    const category = textOrEmpty(row.category)
    if (!category) continue
    countsByCategory[category] = countOf([row])
  }
  return {
    database_host: host,
    counts_by_category_last_30_days: countsByCategory,
    last_10: recent.map((row) => publicSubmission(row)),
  }
}

export const ADMIN_SUBMISSION_HEADERS = {
  "cache-control": "no-store",
  "x-robots-tag": "noindex",
}

export async function adminSubmissionsResponse(request: Request, env: NodeJS.ProcessEnv = process.env) {
  if (!cronAuthorized(request, env)) {
    return Response.json({ ok: false }, { status: 401, headers: ADMIN_SUBMISSION_HEADERS })
  }
  try {
    const report = await submissionReport(databaseUrl(env.DATABASE_URL))
    return Response.json(report, { headers: ADMIN_SUBMISSION_HEADERS })
  } catch (error) {
    console.error(`form submissions report failed ${safeError(error)}`)
    return Response.json({ ok: false }, { status: 500, headers: ADMIN_SUBMISSION_HEADERS })
  }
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
