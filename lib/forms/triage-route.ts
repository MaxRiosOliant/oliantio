import type { HubSpotSubmission } from "../hubspot.ts"
import { emailDomain, safeError } from "./redact.ts"
import { safePageUrl, type FormEmail, sendOutboundEmail } from "./email.ts"
import { jsonOk } from "./http.ts"
import { deliverLeadOutcome, type FormDelivery, type LeadDelivery } from "./deliver.ts"
import {
  filteredCopyText,
  filteredSubject,
  jobSeekerText,
  JOB_SUBJECT,
  leadAckApplies,
  leadAckSubject,
  leadAckText,
  meetingsUrlForAck,
  meetingsUrlForOliantAiAck,
  OLIANT_AI_ACK_SUBJECT,
  oliantAiAckText,
  vendorPitchText,
  VENDOR_SUBJECT,
} from "./triage-mail.ts"
import {
  classifySubmission,
  type ClassifyOptions,
  type TriageCategory,
  type TriageDecision,
  type TriageForm,
  type TriageSubmission,
} from "../triage.ts"
import {
  autoreplyAllowed,
  insertSubmission,
  updateSubmission,
  type NewSubmission,
  type SaveResult,
  type SubmissionPatch,
} from "../db/submissions.ts"

export type RouteInput = {
  form: TriageForm
  name: string
  email: string
  company: string
  leadNeed: string
  /** Stored text. The classifier reads `triageMessage` when that is set. */
  message: string
  triageMessage?: string
  pageUrl: string
  utmSource: string
  utmMedium: string
  utmCampaign: string
  consent: boolean | null
  submission: HubSpotSubmission
  emailMessage: FormEmail
  delivery: FormDelivery
}

export type OutboundEmail = {
  from: string
  to: string
  replyTo?: string
  bcc?: string
  subject: string
  text: string
}

export type RouteDeps = {
  env?: NodeJS.ProcessEnv
  classify?: (submission: TriageSubmission) => Promise<TriageDecision>
  fetchImpl?: ClassifyOptions["fetchImpl"]
  timeoutMs?: number
  save?: (row: NewSubmission) => Promise<SaveResult>
  mark?: (id: string, patch: SubmissionPatch) => Promise<void>
  limits?: (email: string) => Promise<"allow" | "skip" | "unavailable">
  sendOutbound?: (message: OutboundEmail) => Promise<void>
  deliver?: (
    submission: HubSpotSubmission,
    email: FormEmail,
    delivery: FormDelivery,
  ) => Promise<LeadDelivery>
}

function pageOf(pageUrl: string) {
  return safePageUrl(pageUrl)
}

type MailResult = { ok: true } | { ok: false; error: string }

function mailFailure(error: unknown): MailResult {
  const message = safeError(error)
  console.error(`form mail failed ${message}`)
  return { ok: false, error: message }
}

async function sendOnce(
  send: (message: OutboundEmail) => Promise<void>,
  message: OutboundEmail,
): Promise<MailResult> {
  try {
    await send(message)
    return { ok: true }
  } catch (error) {
    return mailFailure(error)
  }
}

/** One attempt, then at most one retry. */
async function sendAtMostTwice(
  send: (message: OutboundEmail) => Promise<void>,
  message: OutboundEmail,
): Promise<MailResult> {
  const first = await sendOnce(send, message)
  if (first.ok) return first
  return sendOnce(send, message)
}

function alertTo(env: NodeJS.ProcessEnv) {
  return env.TRIAGE_FILTERED_COPY_TO?.trim() || env.FORM_TO_EMAIL?.trim() || ""
}

function alertFrom(env: NodeJS.ProcessEnv) {
  return env.FORM_FROM_EMAIL?.trim() || env.TRIAGE_REPLY_FROM?.trim() || env.LEAD_REPLY_FROM?.trim() || ""
}

async function notifySendFailure(
  env: NodeJS.ProcessEnv,
  send: (message: OutboundEmail) => Promise<void>,
  category: TriageCategory,
  email: string,
  error: string,
) {
  const to = alertTo(env)
  if (!to) return
  const from = alertFrom(env)
  if (!from) {
    console.error("form mail alert skipped from is missing")
    return
  }
  const domain = emailDomain(email) || "unknown"
  await sendAtMostTwice(send, {
    from,
    to,
    subject: "Auto-reply failed",
    text: `Auto-reply failed for ${category} from ${domain}: ${error}`,
  })
}

export async function routeSubmission(input: RouteInput, deps: RouteDeps = {}) {
  const env = deps.env ?? process.env
  const classify =
    deps.classify ??
    ((submission: TriageSubmission) =>
      classifySubmission(submission, { env, fetchImpl: deps.fetchImpl, timeoutMs: deps.timeoutMs }))
  const save = deps.save ?? insertSubmission
  const mark = deps.mark ?? updateSubmission
  const limits = deps.limits ?? autoreplyAllowed
  const send = deps.sendOutbound ?? sendPlain
  const deliver = deps.deliver ?? deliverLeadOutcome

  let decision: TriageDecision
  try {
    decision = await classify({
      form: input.form,
      name: input.name,
      email: input.email,
      company: input.company,
      leadNeed: input.leadNeed,
      message: input.triageMessage ?? input.message,
      page: pageOf(input.pageUrl),
    })
  } catch (error) {
    console.error(`triage failed ${safeError(error)}`)
    decision = { category: "lead", confidence: null, reason: "error", model: null }
  }

  const saved = await save({
    form: input.form,
    name: input.name,
    email: input.email,
    company: input.company,
    leadNeed: input.leadNeed,
    message: input.message,
    page: pageOf(input.pageUrl),
    utmSource: input.utmSource,
    utmMedium: input.utmMedium,
    utmCampaign: input.utmCampaign,
    category: decision.category,
    confidence: decision.confidence,
    reason: decision.reason,
    model: decision.model,
    consent: input.consent,
  })

  if (decision.category !== "lead") {
    await routeFiltered(input, decision, saved, { mark, limits, send, env })
    return jsonOk(false)
  }

  const delivered = await deliver(input.submission, input.emailMessage, input.delivery)
  let ackSent = false
  let error: string | null = null
  if (delivered.response.status === 200 && leadAckApplies(input.form, input.pageUrl)) {
    const ack = await sendLeadAck(input, env, send)
    ackSent = ack.ok
    if (!ack.ok) error = ack.error
  }
  if (saved.ok) {
    await mark(saved.id, {
      routedTo: delivered.hubspotOk ? "hubspot" : delivered.emailed ? "resend" : "none",
      hubspotOk: delivered.hubspotOk,
      autoreplySent: false,
      ackSent,
      error,
    })
  }
  if (error) await notifySendFailure(env, send, "lead", input.email, error)
  if (delivered.response.status !== 200) return delivered.response
  return jsonOk(true)
}

async function routeFiltered(
  input: RouteInput,
  decision: TriageDecision,
  saved: SaveResult,
  deps: {
    mark: (id: string, patch: SubmissionPatch) => Promise<void>
    limits: (email: string) => Promise<"allow" | "skip" | "unavailable">
    send: (message: OutboundEmail) => Promise<void>
    env: NodeJS.ProcessEnv
  },
) {
  let autoreplySent = false
  let error: string | null = null
  if (decision.category !== "spam") {
    if (!saved.ok) {
      console.error("form mail skipped database unavailable")
    } else {
      const allowed = await deps.limits(input.email)
      if (allowed === "allow") {
        const reply = await sendAutoReply(input, decision, deps.env, deps.send)
        autoreplySent = reply.ok
        if (!reply.ok) error = reply.error
      } else {
        console.error(`form mail skipped ${allowed === "skip" ? "limit" : "database unavailable"}`)
      }
    }
  }
  if (saved.ok) {
    await deps.mark(saved.id, {
      routedTo: autoreplySent ? "autoreply" : "none",
      hubspotOk: false,
      autoreplySent,
      ackSent: false,
      error,
    })
  }
  if (error) await notifySendFailure(deps.env, deps.send, decision.category, input.email, error)
}

async function sendAutoReply(
  input: RouteInput,
  decision: TriageDecision,
  env: NodeJS.ProcessEnv,
  send: (message: OutboundEmail) => Promise<void>,
): Promise<MailResult> {
  const from = env.TRIAGE_REPLY_FROM?.trim() ?? ""
  if (!from) {
    console.error("form mail skipped TRIAGE_REPLY_FROM is missing")
    return { ok: false, error: "TRIAGE_REPLY_FROM is missing" }
  }
  const visitor =
    decision.category === "job_seeker"
      ? { subject: JOB_SUBJECT, text: jobSeekerText(input.name) }
      : { subject: VENDOR_SUBJECT, text: vendorPitchText(input.name) }
  const sent = await sendAtMostTwice(send, { from, to: input.email, subject: visitor.subject, text: visitor.text })
  if (!sent.ok) return sent

  const copyTo = env.TRIAGE_FILTERED_COPY_TO?.trim() ?? ""
  if (decision.category === "vendor_pitch" && copyTo) {
    await sendOnce(send, {
      from,
      to: copyTo,
      subject: filteredSubject(input.name, input.company),
      text: filteredCopyText({
        form: input.form,
        name: input.name,
        email: input.email,
        company: input.company,
        leadNeed: input.leadNeed,
        message: input.message,
        page: pageOf(input.pageUrl),
        utmSource: input.utmSource,
        utmMedium: input.utmMedium,
        utmCampaign: input.utmCampaign,
        reason: decision.reason,
      }),
    })
  }
  return { ok: true }
}

async function sendLeadAck(
  input: RouteInput,
  env: NodeJS.ProcessEnv,
  send: (message: OutboundEmail) => Promise<void>,
): Promise<MailResult> {
  const from = env.LEAD_REPLY_FROM?.trim() ?? ""
  const replyTo = env.LEAD_REPLY_TO?.trim() ?? ""
  if (!from || !replyTo) {
    console.error("lead ack skipped from or reply-to is missing")
    return { ok: false, error: "LEAD_REPLY_FROM or LEAD_REPLY_TO is missing" }
  }
  const earlyAccess = input.form === "oliant_ai_access"
  const meetingsUrl = earlyAccess
    ? meetingsUrlForOliantAiAck(env.NEXT_PUBLIC_HUBSPOT_MEETINGS_URL)
    : meetingsUrlForAck(env.NEXT_PUBLIC_HUBSPOT_MEETINGS_URL)
  const bcc = env.HUBSPOT_BCC_ADDRESS?.trim() ?? ""
  return sendAtMostTwice(send, {
    from,
    to: input.email,
    replyTo,
    bcc: bcc || undefined,
    subject: earlyAccess ? OLIANT_AI_ACK_SUBJECT : leadAckSubject(input.name),
    text: earlyAccess
      ? oliantAiAckText(input.name, meetingsUrl, from)
      : leadAckText(input.name, meetingsUrl, input.leadNeed, from),
  })
}

async function sendPlain(message: OutboundEmail) {
  await sendOutboundEmail(message)
}
