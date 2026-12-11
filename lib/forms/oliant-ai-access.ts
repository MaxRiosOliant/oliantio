import { BUSINESS_UNIT } from "../../config/hubspot.ts"
import { formContext, hubspotFields, type HubSpotSubmission } from "../hubspot.ts"

import { hiddenEmailFields } from "./attribution.ts"
import { resolveDelivery, type FormDelivery } from "./deliver.ts"
import { formBody, formSubject, type FormEmail } from "./email.ts"
import { admitSubmission, holdSubmission, messageWithWebsite, type FormDeps } from "./hold.ts"
import { jsonError } from "./http.ts"
import { formNames, OLIANT_AI_ACCESS_CONSENT } from "./messages.ts"
import { personNameFields } from "./name.ts"
import { fieldErrorsFrom, oliantAiAccessSchema, type OliantAiAccessInput } from "./schema.ts"
import { routeSubmission, type RouteDeps } from "./triage-route.ts"

const FORM_ID_ENV = "HUBSPOT_FORM_OLIANT_AI"
const SUBSCRIPTION_ID_ENV = "HUBSPOT_OLIANT_AI_SUBSCRIPTION_ID"
const SUBSCRIPTION_ID = /^[1-9]\d{0,15}$/

export function oliantAiFormId(env: NodeJS.ProcessEnv = process.env) {
  return (env[FORM_ID_ENV] ?? "").trim().replace(/^['"]|['"]$/g, "").trim()
}

export function oliantAiSubscriptionId(env: NodeJS.ProcessEnv = process.env): number | null {
  const raw = env[SUBSCRIPTION_ID_ENV]?.trim() ?? ""
  if (!SUBSCRIPTION_ID.test(raw)) return null
  const id = Number(raw)
  return Number.isSafeInteger(id) ? id : null
}

function missingSubscriptionMessage(env: NodeJS.ProcessEnv) {
  const raw = env[SUBSCRIPTION_ID_ENV]?.trim() ?? ""
  const problem = raw === "" ? "is missing" : "is not a subscription id"
  return `Missing HubSpot subscription id: ${SUBSCRIPTION_ID_ENV} ${problem}`
}

/** Empty when HubSpot can take the signup. Otherwise the fallback email is used. */
function hubspotConfigError(env: NodeJS.ProcessEnv) {
  const problems: string[] = []
  if (!oliantAiFormId(env)) problems.push(`Missing HubSpot form id: ${FORM_ID_ENV} is missing`)
  if (oliantAiSubscriptionId(env) === null) problems.push(missingSubscriptionMessage(env))
  return problems.join("; ")
}

export function oliantAiFields(data: OliantAiAccessInput) {
  return [
    { label: "Name", value: data.name },
    { label: "Work email", value: data.email },
    { label: "Company", value: data.company },
    { label: "Company website", value: data.website },
    {
      label: "What would you like to learn about how AI describes your business?",
      value: data.message,
    },
    { label: "Consent", value: "Yes" },
    ...hiddenEmailFields(data),
  ]
}

export function buildOliantAiEmail(data: OliantAiAccessInput, submittedAt: Date): FormEmail {
  return {
    replyTo: data.email,
    subject: formSubject(formNames.oliant_ai_access, data.name),
    text: formBody(oliantAiFields(data), data.pageUrl, submittedAt),
  }
}

export function oliantAiSubmission(
  data: OliantAiAccessInput,
  cookieHeader: string | null,
  env: NodeJS.ProcessEnv = process.env,
): HubSpotSubmission {
  const subscriptionTypeId = oliantAiSubscriptionId(env)
  const submission: HubSpotSubmission = {
    formGuid: oliantAiFormId(env),
    formIdEnv: FORM_ID_ENV,
    fields: hubspotFields([
      { name: "email", value: data.email },
      ...personNameFields(data.name),
      { name: "company", value: data.company },
      { name: "website", value: data.website },
      { name: "message", value: data.message, multiline: true },
      { name: "business_unit", value: BUSINESS_UNIT },
      { name: "utm_source", value: data.utm_source },
      { name: "utm_medium", value: data.utm_medium },
      { name: "utm_campaign", value: data.utm_campaign },
    ]),
    context: formContext(cookieHeader, data.pageUrl, data.pageName),
  }
  if (subscriptionTypeId === null) return submission
  submission.legalConsentOptions = {
    consent: {
      consentToProcess: true,
      text: OLIANT_AI_ACCESS_CONSENT,
      communications: [
        {
          value: true,
          subscriptionTypeId,
          text: OLIANT_AI_ACCESS_CONSENT,
        },
      ],
    },
  }
  return submission
}

type AccessDeps = FormDeps & Pick<RouteDeps, "classify" | "limits" | "sendOutbound">

export function handleOliantAiAccess(
  request: Request,
  now = Date.now(),
  delivery?: FormDelivery | ((message: FormEmail) => Promise<void>),
  env: NodeJS.ProcessEnv = process.env,
  deps: AccessDeps = {},
) {
  return submitOliantAiAccess(request, now, resolveDelivery(delivery), env, deps)
}

async function submitOliantAiAccess(
  request: Request,
  now: number,
  delivery: FormDelivery,
  env: NodeJS.ProcessEnv,
  deps: AccessDeps,
) {
  const admission = await admitSubmission(request, now, deps)
  if (admission.type === "done") return admission.response
  if (admission.type === "honeypot") {
    return holdSubmission("oliant_ai_access", admission.body, "honeypot", "honeypot", deps.save)
  }
  if (admission.type === "blocked") {
    return holdSubmission("oliant_ai_access", admission.body, "blocked", admission.reason, deps.save)
  }

  const parsed = oliantAiAccessSchema.safeParse(admission.body)
  if (!parsed.success) return jsonError(400, fieldErrorsFrom(parsed.error))

  const data = parsed.data
  const configError = hubspotConfigError(env)
  const gated =
    configError === ""
      ? delivery
      : {
          ...delivery,
          submitHubSpot: async () => ({
            ok: false as const,
            status: 0,
            message: configError,
          }),
        }

  return routeSubmission(
    {
      form: "oliant_ai_access",
      name: data.name,
      email: data.email,
      company: data.company,
      leadNeed: "",
      message: messageWithWebsite(data.message, data.website),
      triageMessage: data.message,
      pageUrl: data.pageUrl,
      utmSource: data.utm_source,
      utmMedium: data.utm_medium,
      utmCampaign: data.utm_campaign,
      consent: true,
      submission: oliantAiSubmission(data, request.headers.get("cookie"), env),
      emailMessage: buildOliantAiEmail(data, new Date(now)),
      delivery: gated,
    },
    {
      env,
      save: deps.save,
      classify: deps.classify,
      limits: deps.limits,
      sendOutbound: deps.sendOutbound,
    },
  )
}

export function POST(request: Request) {
  return handleOliantAiAccess(request)
}
