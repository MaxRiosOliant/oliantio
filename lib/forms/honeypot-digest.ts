import {
  claimHoneypotDigest,
  releaseHoneypotDigest,
  type ClaimedHoneypots,
  type HoneypotDigestRow,
} from "../db/submissions.ts"
import { oneLine, sendOutboundEmail, type OutboundEmail } from "./email.ts"
import { formNames } from "./messages.ts"
import { safeError } from "./redact.ts"

export const DIGEST_TIME_ZONE = "America/Chicago"

export type { ClaimedHoneypots, HoneypotDigestRow }

type DigestEnv = {
  FORM_TO_EMAIL?: string
  FORM_FROM_EMAIL?: string
}

type DigestDeps = {
  now?: number
  env?: DigestEnv
  claim?: (cutoff: Date, now: number) => Promise<ClaimedHoneypots>
  release?: (claimedAt: string) => Promise<void>
  send?: (message: OutboundEmail) => Promise<void>
}

/** Midnight at the start of the calendar day that contains `now`, in `timeZone`. */
export function startOfZonedDay(now: number, timeZone: string) {
  const date = zonedDate(new Date(now).toISOString(), timeZone)
  const [year, month, day] = date.split("-").map(Number)
  const utcMidnight = Date.UTC(year, month - 1, day, 0, 0, 0)
  const seen = zonedParts(new Date(utcMidnight), timeZone)
  const seenAsUtc = Date.UTC(seen.year, seen.month - 1, seen.day, seen.hour, seen.minute, seen.second)
  return new Date(utcMidnight - (seenAsUtc - utcMidnight))
}

export function digestCutoff(now: number) {
  return startOfZonedDay(now, DIGEST_TIME_ZONE)
}

export function zonedDate(instant: string, timeZone: string) {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) return ""
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

export function honeypotDigestMessage(rows: readonly HoneypotDigestRow[], addresses: { from: string; to: string }): OutboundEmail {
  const sorted = [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const days = [...new Set(sorted.map((row) => zonedDate(row.createdAt, DIGEST_TIME_ZONE)).filter(Boolean))]
  const when = days.length === 1 ? days[0] : days.length > 1 ? `${days[0]} to ${days[days.length - 1]}` : "review"
  const count = sorted.length
  const lines = sorted.map((row) =>
    [row.createdAt, formLabel(row.form), row.name, row.email].map((value) => oneLine(value) || "-").join(" | "),
  )
  const noun = count === 1 ? "block" : "blocks"
  return {
    from: addresses.from,
    to: addresses.to,
    subject: `[oliant.io] Honeypot blocks ${when} (${count})`,
    text: [
      `${count} honeypot ${noun} from ${when} (America/Chicago). Times below are UTC.`,
      "Each one was stored and not emailed on its own, so a person caught by the hidden field is listed here.",
      "",
      "Time (UTC) | Form | Name | Email",
      ...lines,
    ].join("\n"),
  }
}

function formLabel(form: string) {
  if (form === "contact" || form === "schedule" || form === "newsletter" || form === "oliant_ai_access") {
    return formNames[form]
  }
  return oneLine(form) || "-"
}

function digestAddresses(env: DigestEnv | NodeJS.ProcessEnv) {
  const to = env.FORM_TO_EMAIL?.trim() ?? ""
  const from = env.FORM_FROM_EMAIL?.trim() ?? ""
  if (!to || !/no-reply@/i.test(from)) {
    throw new Error("Missing FORM_TO_EMAIL or FORM_FROM_EMAIL")
  }
  return { from, to }
}

/**
 * One email for every honeypot row from before today's America/Chicago midnight.
 * Sending claims the rows first, so a second run the same day finds nothing.
 * A failed send puts the rows back. No rows means no email.
 */
export async function sendHoneypotDigest(deps: DigestDeps = {}) {
  const now = deps.now ?? Date.now()
  const env = deps.env ?? process.env
  const claim = deps.claim ?? claimHoneypotDigest
  const release = deps.release ?? releaseHoneypotDigest
  const send = deps.send ?? sendOutboundEmail
  const claimed = await claim(digestCutoff(now), now)
  if (claimed.rows.length === 0) return { sent: false, count: 0 }

  try {
    await send(honeypotDigestMessage(claimed.rows, digestAddresses(env)))
    return { sent: true, count: claimed.rows.length }
  } catch (error) {
    if (claimed.claimedAt) {
      try {
        await release(claimed.claimedAt)
      } catch (releaseError) {
        console.error(`honeypot digest release failed ${safeError(releaseError)}`)
      }
    }
    throw error
  }
}

function zonedParts(date: Date, timeZone: string) {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
  const map: Record<string, string> = {}
  for (const part of format.formatToParts(date)) map[part.type] = part.value
  let hour = Number(map.hour)
  if (hour === 24) hour = 0
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour,
    minute: Number(map.minute),
    second: Number(map.second),
  }
}
