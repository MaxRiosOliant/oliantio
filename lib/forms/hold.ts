import { loadBlocklistEntries } from "../db/blocklist.ts"
import {
  insertSubmission,
  type NewSubmission,
  type SubmissionCategory,
  type SubmissionForm,
} from "../db/submissions.ts"
import { safePageUrl } from "./email.ts"
import { admit, jsonOk, type AdmitOptions } from "./http.ts"
import { safeError } from "./redact.ts"

export type FormDeps = {
  save?: (row: NewSubmission) => Promise<{ ok: true; id: string } | { ok: false }>
  loadBlocklist?: AdmitOptions["loadBlocklist"]
}

const TEXT_MAX = 256
const MESSAGE_MAX = 5000
const EMAIL_MAX = 254

/**
 * Honeypot and blocklist hits are stored and answered with success.
 * They are not mailed, classified, or sent to HubSpot.
 */
export function admitSubmission(request: Request, now: number, deps: FormDeps = {}) {
  return admit(request, now, {
    loadBlocklist: deps.loadBlocklist ?? loadBlocklistEntries,
  })
}

export function droppedSubmission(
  form: SubmissionForm,
  body: unknown,
  category: Extract<SubmissionCategory, "honeypot" | "blocked">,
  reason: string,
): NewSubmission {
  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {}
  const page = safePageUrl(typeof record.pageUrl === "string" ? record.pageUrl : "")
  return {
    form,
    name: clean(record.name, TEXT_MAX),
    email: clean(record.email, EMAIL_MAX),
    company: optional(record.company, TEXT_MAX),
    leadNeed: optional(record.leadNeed, TEXT_MAX),
    message: messageWithWebsite(clean(record.message, MESSAGE_MAX), clean(record.website, 2000)),
    page: page || null,
    utmSource: optional(record.utm_source, 200),
    utmMedium: optional(record.utm_medium, 200),
    utmCampaign: optional(record.utm_campaign, 200),
    category,
    confidence: null,
    reason,
    model: null,
    consent: null,
  }
}

export async function holdSubmission(
  form: SubmissionForm,
  body: unknown,
  category: Extract<SubmissionCategory, "honeypot" | "blocked">,
  reason: string,
  save: FormDeps["save"] = insertSubmission,
) {
  try {
    await save(droppedSubmission(form, body, category, reason))
  } catch (error) {
    console.error(`form store failed ${safeError(error)}`)
  }
  return jsonOk(false)
}

/** Keep a company website on the stored row without sending it to the classifier. */
export function messageWithWebsite(message: string, website: string) {
  const site = website.trim()
  const text = message.trim()
  if (!site) return text
  const line = `Company website: ${site}`
  return text ? `${line}\n\n${text}` : line
}

function clean(value: unknown, max: number) {
  if (typeof value !== "string") return ""
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
}

function optional(value: unknown, max: number) {
  const text = clean(value, max)
  return text || null
}
