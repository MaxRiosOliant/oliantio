import { site } from "../../config/site.ts"

import { oneLine, safePageUrl } from "./email.ts"
import { publicMeetingsUrl } from "./meetings.ts"

const NAME = /^[\p{L}][\p{L}\p{M} .'-]{0,60}$/u

export function greeting(name: string) {
  const clean = oneLine(name)
  if (NAME.test(clean)) return `Hello ${clean},`
  return "Hello,"
}

/** Plain text. No links. */
export function vendorPitchText(name: string) {
  return `${greeting(name)}

Thank you for your note. Oliant is not looking for this kind of offer, and we will not reply further.

Oliant`
}

export function jobSeekerText(name: string) {
  return `${greeting(name)}

Thank you for your interest in working at Oliant. We read applications on our careers site, and we do not review applications sent through this form.

${site.careersUrl}

Oliant`
}

export function leadAckText(name: string, meetingsUrl: string) {
  const booking = meetingsUrl
    ? `\n\nIf you would like to book a time now, use this link:\n${meetingsUrl}`
    : ""
  return `${greeting(name)}

Thank you for contacting Oliant. We have your message, and someone from the team will reply.${booking}

Oliant`
}

export function meetingsUrlForAck(value: string | undefined) {
  const base = publicMeetingsUrl(value)
  if (!base) return ""
  const url = new URL(base)
  url.searchParams.set("utm_source", "lead-ack")
  return url.toString()
}

/** A schedule-a-call submission already finished in HubSpot Meetings. */
export function scheduleAlreadyBooked(pageUrl: string) {
  const safe = safePageUrl(pageUrl)
  if (!safe) return false
  const url = new URL(safe)
  const host = url.hostname.toLowerCase()
  if (host.endsWith(".hubspot.com") && host.includes("meetings")) return true
  const booked = (url.searchParams.get("booked") ?? "").toLowerCase()
  return booked === "1" || booked === "true"
}

export function leadAckApplies(form: "contact" | "schedule", pageUrl: string) {
  if (form === "contact") return true
  return !scheduleAlreadyBooked(pageUrl)
}

export function filteredSubject(name: string, company: string) {
  return oneLine(`[Filtered: vendor pitch] ${name || "Unknown"} – ${company}`)
}

export function filteredCopyText(input: {
  form: string
  name: string
  email: string
  company: string
  leadNeed: string
  message: string
  page: string
  utmSource: string
  utmMedium: string
  utmCampaign: string
  reason: string
}) {
  return [
    `Reason: ${oneLine(input.reason)}`,
    "",
    `Form: ${input.form}`,
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Company: ${input.company}`,
    `Need: ${input.leadNeed}`,
    `Message: ${input.message}`,
    `Page: ${input.page}`,
    `utm_source: ${input.utmSource}`,
    `utm_medium: ${input.utmMedium}`,
    `utm_campaign: ${input.utmCampaign}`,
  ].join("\n")
}

export const VENDOR_SUBJECT = "Your message to Oliant"
export const JOB_SUBJECT = "Your message to Oliant"
export const LEAD_ACK_SUBJECT = "We received your message"
