// Submits each form to a running server and checks for HTTP 200.
// A successful HubSpot submit does not send email. To check the Resend fallback,
// point one HUBSPOT_FORM_* value at a bad id, restart the server, and confirm the inbox.
// Campaign Monitor is not called. Export steps are in lib/forms/newsletter.ts.
//
// node --experimental-strip-types --disable-warning=ExperimentalWarning scripts/forms-e2e.mts

import { readFileSync } from "node:fs"
import { HONEYPOT_FIELD } from "../lib/forms/spam.ts"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

function loadEnv(file: string) {
  const text = readFileSync(path.join(root, file), "utf8")
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const eq = trimmed.indexOf("=")
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) process.env[key] = value
  }
}

loadEnv(".env.local")

const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:3210"
const toEmail = process.env.FORM_TO_EMAIL?.trim() ?? "ada@example.com"
const [localPart, domain] = toEmail.split("@")
const testEmail =
  localPart && domain ? `${localPart.split("+")[0]}+formtest@${domain}` : "ada@example.com"
const token = `e2e-${Date.now()}`
const startedAt = Date.now() - 10_000

async function submit(pathname: string, body: Record<string, unknown>) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.50" },
    body: JSON.stringify({
      [HONEYPOT_FIELD]: "",
      startedAt,
      pageUrl: `${baseUrl}${pathname}`,
      pageName: "E2E",
      ...body,
    }),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(`${pathname} returned ${response.status} ${JSON.stringify(payload)}`)
  }
  return payload
}

console.log(`Submitting forms to ${baseUrl} as ${testEmail}`)

await submit("/api/forms/contact-us", {
  name: `E2E ${token}`,
  email: testEmail,
  company: "E2E",
  leadNeed: "other",
  topic: "other",
  message: `Contact check ${token}. This is a form smoke test.`,
  consent: true,
})
await submit("/api/forms/schedule-a-call", {
  name: `E2E ${token}`,
  email: testEmail,
  message: `Schedule check ${token}`,
  topic: "Other",
})
await submit("/api/forms/newsletter", { email: testEmail, terms: true })
await submit("/api/forms/oliant-ai-access", {
  name: `E2E ${token}`,
  email: testEmail,
  company: "E2E",
  website: "https://example.com",
  message: `Access check ${token}`,
  consent: true,
})

console.log("All four forms returned 200")
