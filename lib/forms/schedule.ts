import { BUSINESS_UNIT } from "../../config/hubspot.ts"
import { formContext, formGuid, hubspotFields, type HubSpotSubmission } from "../hubspot.ts"

import { hiddenEmailFields } from "./attribution.ts"
import { resolveDelivery, type FormDelivery } from "./deliver.ts"
import { routeSubmission } from "./triage-route.ts"
import { formBody, formSubject, type FormEmail } from "./email.ts"
import { admitSubmission, holdSubmission, type FormDeps } from "./hold.ts"
import { jsonError } from "./http.ts"
import { formNames } from "./messages.ts"
import { personNameFields } from "./name.ts"
import { scheduleSchema, fieldErrorsFrom, type ScheduleInput } from "./schema.ts"

export function scheduleFields(data: ScheduleInput) {
  return [
    { label: "Name", value: data.name },
    { label: "Email Address", value: data.email },
    { label: "How can I help you?", value: data.message },
    { label: "What service are you interested in?", value: data.topic },
    ...hiddenEmailFields(data),
  ]
}

export function buildScheduleEmail(data: ScheduleInput, submittedAt: Date): FormEmail {
  return {
    replyTo: data.email,
    subject: formSubject(formNames.schedule, data.name || data.email),
    text: formBody(scheduleFields(data), data.pageUrl, submittedAt),
  }
}

function scheduleMessage(data: ScheduleInput) {
  if (!data.topic) return data.message
  return `${data.message}\n\nService: ${data.topic}`
}

export function scheduleSubmission(data: ScheduleInput, cookieHeader: string | null): HubSpotSubmission {
  return {
    formGuid: formGuid("HUBSPOT_FORM_SCHEDULE"),
    fields: hubspotFields([
      { name: "email", value: data.email },
      ...personNameFields(data.name),
      { name: "message", value: scheduleMessage(data), multiline: true },
      { name: "business_unit", value: BUSINESS_UNIT },
      { name: "utm_source", value: data.utm_source },
      { name: "utm_medium", value: data.utm_medium },
      { name: "utm_campaign", value: data.utm_campaign },
    ]),
    context: formContext(cookieHeader, data.pageUrl, data.pageName),
  }
}

export function handleSchedule(
  request: Request,
  now = Date.now(),
  delivery?: FormDelivery | ((message: FormEmail) => Promise<void>),
  deps: FormDeps = {},
) {
  return submitSchedule(request, now, resolveDelivery(delivery), deps)
}

async function submitSchedule(request: Request, now: number, delivery: FormDelivery, deps: FormDeps) {
  const admission = await admitSubmission(request, now, deps)
  if (admission.type === "done") return admission.response
  if (admission.type === "honeypot") {
    return holdSubmission("schedule", admission.body, "honeypot", "honeypot", deps.save)
  }
  if (admission.type === "blocked") {
    return holdSubmission("schedule", admission.body, "blocked", admission.reason, deps.save)
  }

  const parsed = scheduleSchema.safeParse(admission.body)
  if (!parsed.success) return jsonError(400, fieldErrorsFrom(parsed.error))

  const data = parsed.data
  return routeSubmission({
    form: "schedule",
    name: data.name,
    email: data.email,
    company: "",
    leadNeed: "",
    message: scheduleMessage(data),
    pageUrl: data.pageUrl,
    utmSource: data.utm_source,
    utmMedium: data.utm_medium,
    utmCampaign: data.utm_campaign,
    consent: null,
    submission: scheduleSubmission(data, request.headers.get("cookie")),
    emailMessage: buildScheduleEmail(data, new Date(now)),
    delivery,
  })
}

export function POST(request: Request) {
  return handleSchedule(request)
}
