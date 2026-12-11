import { site } from "../../config/site.ts"
import type { TriageForm } from "../triage.ts"

import { oneLine, safePageUrl } from "./email.ts"
import { publicMeetingsUrl } from "./meetings.ts"
import { splitPersonName } from "./name.ts"

const GIVEN_NAME = /^[\p{L}][\p{L}\p{M}'-]{0,40}$/u

const ABOUT_NEED: Record<string, string> = {
  automate_workflow: " about automating a workflow",
  ai_reliability: " about making an AI feature reliable",
  human_operations: " about human review and operations",
  growth_funnel: " about rebuilding your growth funnel",
  qa_team: " about a dedicated QA team",
  engineering_project: " about your engineering project",
}

/** The firstname sent to HubSpot, when it is a plain given name. */
export function givenName(fullName: string) {
  const first = splitPersonName(oneLine(fullName)).firstname
  if (GIVEN_NAME.test(first)) return first
  return ""
}

function hi(fullName: string) {
  const first = givenName(fullName)
  return first ? `Hi ${first},` : "Hi there,"
}

/** Display name of a From header such as `Max Rios, Oliant <max@oliant.io>`. */
export function senderFirstName(from: string) {
  const display = from.replace(/<[^>]*>/g, " ").replace(/^"(.*)"$/, "$1")
  return givenName(display)
}

function aboutNeed(leadNeed: string) {
  return ABOUT_NEED[leadNeed] ?? ""
}

/** Plain text. No links. */
export function vendorPitchText(name: string) {
  return `${hi(name)}

Thanks for getting in touch. Our contact form is reserved for companies interested in our services, so we don't review sales, partnership or service offers sent through it, and we won't be following up on this message.

Please remove oliant.io from your outreach lists and don't use our contact form for future offers.

Regards,
OLIANT`
}

export function jobSeekerText(name: string) {
  const careersUrl = site.careersUrl.replace(/\/$/, "")
  return `${hi(name)}

Thanks for your interest in joining OLIANT. We don't review applications sent through our contact form. You can see our open positions and apply at ${careersUrl}.

Regards,
OLIANT`
}

export function leadAckSubject(name: string) {
  const first = givenName(name)
  if (!first) return "Thanks, we've received your message"
  return `Thanks, ${first}, we've received your message`
}

export function leadAckText(name: string, meetingsUrl: string, leadNeed = "", from = "") {
  const booking = meetingsUrl
    ? `\n\nIf you'd rather talk sooner, you can book a call at a time that suits you:\n${meetingsUrl}`
    : ""
  const sender = senderFirstName(from)
  const signoff = sender ? `Talk soon,\n${sender}\nOLIANT` : "Talk soon,\nOLIANT"
  return `${hi(name)}

Thanks for contacting OLIANT. We've received your message${aboutNeed(leadNeed)} and someone from our team will get back to you shortly.${booking}

${signoff}`
}

function meetingsUrlWithSource(value: string | undefined, source: string) {
  const base = publicMeetingsUrl(value)
  if (!base) return ""
  const url = new URL(base)
  url.searchParams.set("utm_source", source)
  return url.toString()
}

export function meetingsUrlForAck(value: string | undefined) {
  return meetingsUrlWithSource(value, "lead-ack")
}

export function meetingsUrlForOliantAiAck(value: string | undefined) {
  return meetingsUrlWithSource(value, "oliant-ai-ack")
}

export const OLIANT_AI_ACK_SUBJECT = "You're on the Oliant.AI early-access list"

export function oliantAiAckText(name: string, meetingsUrl: string, from = "") {
  const sender = senderFirstName(from)
  const signoff = sender ? `Talk soon,\n${sender}\nOLIANT` : "Talk soon,\nOLIANT"
  const booking = meetingsUrl
    ? `\n\nIn the meantime, if you'd like to talk about how AI assistants describe your business, you can book a call:\n${meetingsUrl}`
    : ""
  return `${hi(name)}

Thanks for your interest in Oliant.AI. You're on the early-access list, and we'll email you an invitation as soon as a spot opens.${booking}

${signoff}`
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

export function leadAckApplies(form: TriageForm, pageUrl: string) {
  if (form === "schedule") return !scheduleAlreadyBooked(pageUrl)
  return true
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

export const VENDOR_SUBJECT = "About your message to Oliant"
export const JOB_SUBJECT = "Thanks for your interest in working with Oliant"
