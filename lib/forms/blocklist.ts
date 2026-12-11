import { emailDomain } from "./redact.ts"
import { emailSchema } from "./schema.ts"

export const BLOCKLIST_TYPES = ["email", "domain", "pattern"] as const

export type BlocklistType = (typeof BLOCKLIST_TYPES)[number]

export type BlocklistEntry = {
  value: string
  type: BlocklistType
}

/** Why a submission was held. Stored on the row and written to the log. */
export const BLOCK_REASONS = [
  "blocklist-email",
  "blocklist-domain",
  "blocklist-pattern",
  "gmail-dots",
  "random-name",
] as const

export type BlockReason = (typeof BLOCK_REASONS)[number]

const PATTERN_MAX = 200
const EMAIL_MATCH_MAX = 1000
const NAME_MATCH_MAX = 256

/** A normal name made of capitalized words, including McDonald and MaryAnne. */
const CAPITALIZED_NAME = /^[A-Z][a-z]+(?:[A-Z][a-z]+)*$/

const DOMAIN =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/

export const BLOCKLIST_ADD_USAGE =
  "Usage: npm run blocklist:add -- <value> [email|domain|pattern]\npattern is a case-insensitive regular expression matched against the whole email address."

export function isBlocklistType(value: string): value is BlocklistType {
  return (BLOCKLIST_TYPES as readonly string[]).includes(value)
}

export function submissionIdentity(body: unknown) {
  if (!body || typeof body !== "object") return { email: "", name: "" }
  const record = body as Record<string, unknown>
  return {
    email: typeof record.email === "string" ? record.email.trim() : "",
    name: typeof record.name === "string" ? record.name.trim() : "",
  }
}

/** Gmail addresses whose local part contains 4 or more dots. googlemail.com is not included. */
export function gmailDotsBlocked(email: string) {
  const trimmed = email.trim().toLowerCase()
  const at = trimmed.lastIndexOf("@")
  if (at <= 0 || trimmed.indexOf("@") !== at) return false
  if (emailDomain(trimmed) !== "gmail.com") return false
  const local = trimmed.slice(0, at)
  let dots = 0
  for (const char of local) {
    if (char === ".") dots += 1
  }
  return dots >= 4
}

/**
 * One word of 15 or more letters, mixed case at random, such as XrVIlWWRLqsjosArRJPWwKR.
 * Capitalized names (MaryAnneJohnson, Venkatasubramanian) are not blocked.
 */
export function randomMixedNameBlocked(name: string) {
  const trimmed = name.trim()
  if (trimmed.length < 15 || /\s/.test(trimmed)) return false
  if (!/^[A-Za-z]+$/.test(trimmed)) return false
  if (!/[A-Z]/.test(trimmed) || !/[a-z]/.test(trimmed)) return false
  if (CAPITALIZED_NAME.test(trimmed)) return false
  if (!/[A-Z]{2}/.test(trimmed)) return false
  let transitions = 0
  for (let index = 1; index < trimmed.length; index += 1) {
    if (isUpper(trimmed[index - 1] ?? "") !== isUpper(trimmed[index] ?? "")) transitions += 1
  }
  return transitions >= 4
}

function isUpper(char: string) {
  return char >= "A" && char <= "Z"
}

export function blockReason(
  input: { email: string; name: string },
  entries: readonly BlocklistEntry[],
): BlockReason | null {
  const email = input.email.trim().slice(0, EMAIL_MATCH_MAX).toLowerCase()
  const name = input.name.trim().slice(0, NAME_MATCH_MAX)
  const domain = emailDomain(email)
  for (const entry of entries) {
    const listed = listedReason(entry, email, domain)
    if (listed) return listed
  }
  if (gmailDotsBlocked(email)) return "gmail-dots"
  if (randomMixedNameBlocked(name)) return "random-name"
  return null
}

function listedReason(entry: BlocklistEntry, email: string, domain: string): BlockReason | null {
  const value = entry.value.trim()
  if (!value) return null
  if (entry.type === "email") {
    return email && value.toLowerCase() === email ? "blocklist-email" : null
  }
  if (entry.type === "domain") {
    const host = value.toLowerCase().replace(/^@/, "")
    return domain && host === domain ? "blocklist-domain" : null
  }
  if (value.length > PATTERN_MAX || !email) return null
  try {
    return new RegExp(value, "i").test(email) ? "blocklist-pattern" : null
  } catch {
    return null
  }
}

export type ResolvedBlocklist =
  | { ok: true; value: string; type: BlocklistType }
  | { ok: false; message: string }

export function resolveBlocklistInput(rawValue: string, rawType?: string): ResolvedBlocklist {
  const value = rawValue.trim()
  const typeText = rawType?.trim().toLowerCase() ?? ""
  if (!value) return { ok: false, message: BLOCKLIST_ADD_USAGE }
  if (typeText && !isBlocklistType(typeText)) {
    return { ok: false, message: `Type must be email, domain, or pattern.\n${BLOCKLIST_ADD_USAGE}` }
  }
  const type = (typeText || inferBlocklistType(value)) as BlocklistType | ""
  if (!type) return { ok: false, message: `Pass a type: email, domain, or pattern.\n${BLOCKLIST_ADD_USAGE}` }
  return normalizeBlocklist(value, type)
}

function inferBlocklistType(value: string): BlocklistType | "" {
  if (emailSchema.safeParse(value).success) return "email"
  if (isDomain(value)) return "domain"
  return ""
}

function normalizeBlocklist(value: string, type: BlocklistType): ResolvedBlocklist {
  if (type === "email") {
    const parsed = emailSchema.safeParse(value)
    if (!parsed.success) return { ok: false, message: "Value must be an email address." }
    return { ok: true, value: parsed.data.toLowerCase(), type }
  }
  if (type === "domain") {
    const domain = value.toLowerCase().replace(/^@/, "")
    if (!isDomain(domain)) return { ok: false, message: "Value must be a domain, such as example.com." }
    return { ok: true, value: domain, type }
  }
  if (value.length > PATTERN_MAX) return { ok: false, message: "Pattern must be 200 characters or fewer." }
  try {
    new RegExp(value, "i")
  } catch {
    return { ok: false, message: "Pattern is not a valid regular expression." }
  }
  return { ok: true, value, type: "pattern" }
}

function isDomain(value: string) {
  return DOMAIN.test(value.trim().toLowerCase().replace(/^@/, ""))
}
