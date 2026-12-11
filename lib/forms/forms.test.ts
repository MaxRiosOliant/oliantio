import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { afterEach, beforeEach, describe, it } from "node:test"

import { BUSINESS_UNIT } from "../../config/hubspot.ts"
import type { NewSubmission } from "../db/submissions.ts"
import { readHubSpotConfig, submitHubSpotForm, type HubSpotSubmission } from "../hubspot.ts"
import type { FormDeps } from "./hold.ts"
import { contactFormId, handleContact } from "./contact.ts"
import { formSubject, safePageUrl, type FormEmail } from "./email.ts"
import { publicMeetingsUrl } from "./meetings.ts"
import { FORM_ERROR, formNames, OLIANT_AI_ACCESS_CONSENT, OLIANT_AI_ACCESS_SUCCESS } from "./messages.ts"
import {
  handleOliantAiAccess,
  oliantAiFormId,
  oliantAiSubscriptionId,
} from "./oliant-ai-access.ts"
import { subscriberAccepted } from "./newsletter.ts"
import { handleSchedule } from "./schedule.ts"
import { HONEYPOT_FIELD, RATE_LIMIT, resetRateLimit } from "./spam.ts"
import { VENDOR_SUBJECT } from "./triage-mail.ts"
import {
  handleNewsletter,
  NEWSLETTER_COMMUNICATION_TEXT,
  NEWSLETTER_CONSENT_TEXT,
  newsletterSubscriptionId,
} from "./subscribe.ts"
import { captureLandingUtm, readLandingUtm } from "./utm.ts"

const now = Date.parse("2026-11-21T18:00:00.000Z")

function post(
  url: string,
  body: unknown,
  ip = "203.0.113.10",
  extraHeaders: Record<string, string> = {},
) {
  return new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
      ...extraHeaders,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  })
}

function ready(extra: Record<string, unknown> = {}) {
  return {
    [HONEYPOT_FIELD]: "",
    startedAt: now - 10_000,
    pageUrl: "https://www.oliant.io/schedule-a-call",
    ...extra,
  }
}

const isolatedEnv = [
  "DATABASE_URL",
  "OPENAI_API_KEY",
  "OPENAI_MODEL",
  "TRIAGE_ENABLED",
  "TRIAGE_MIN_CONFIDENCE",
  "TRIAGE_REPLY_FROM",
  "TRIAGE_FILTERED_COPY_TO",
  "FORM_TO_EMAIL",
  "LEAD_REPLY_FROM",
  "LEAD_REPLY_TO",
  "HUBSPOT_BCC_ADDRESS",
] as const

const ambientEnv = new Map<string, string | undefined>()

beforeEach(() => {
  resetRateLimit()
  for (const name of isolatedEnv) {
    ambientEnv.set(name, process.env[name])
    delete process.env[name]
  }
})

afterEach(() => {
  for (const [name, value] of ambientEnv) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
  ambientEnv.clear()
})

describe("schedule a call", () => {
  it("returns field errors and does not send when the email is invalid", async () => {
    const sent: FormEmail[] = []
    const response = await handleSchedule(
      post("http://local/api/forms/schedule-a-call", ready({ name: "Jane", email: "not-an-email", message: "Hello" })),
      now,
      async (message) => {
        sent.push(message)
      },
    )
    const body = await response.json()
    assert.equal(response.status, 400)
    assert.equal(body.ok, false)
    assert.equal(body.message, FORM_ERROR)
    assert.match(body.fieldErrors.email, /email/i)
    assert.equal(sent.length, 0)
  })

  it("requires a message", async () => {
    const response = await handleSchedule(
      post(
        "http://local/api/forms/schedule-a-call",
        ready({ name: "Jane", email: "jane@example.com", message: "  " }),
      ),
      now,
      async () => {},
    )
    const body = await response.json()
    assert.equal(response.status, 400)
    assert.match(body.fieldErrors.message, /required/i)
  })

  it("rejects a topic outside the list", async () => {
    const response = await handleSchedule(
      post(
        "http://local/api/forms/schedule-a-call",
        ready({ name: "Jane", email: "jane@example.com", message: "Hello", topic: "Spam" }),
      ),
      now,
      async () => {},
    )
    const body = await response.json()
    assert.equal(body.fieldErrors.topic.length > 0, true)
  })

  it("sends every labeled field, the page, and the timestamp", async () => {
    const sent: FormEmail[] = []
    const response = await handleSchedule(
      post(
        "http://local/api/forms/schedule-a-call",
        ready({
          name: "Jane Doe",
          email: "jane@example.com",
          message: "We need a team.",
          topic: "QA & Testing",
          pageUrl: "https://www.oliant.io/schedule-a-call?ref=home",
        }),
      ),
      now,
      async (message) => {
        sent.push(message)
      },
    )
    assert.equal(response.status, 200)
    assert.equal(sent.length, 1)
    const email = sent[0]
    assert.equal(email.replyTo, "jane@example.com")
    assert.equal(email.subject, `[oliant.io] ${formNames.schedule} — Jane Doe`)
    assert.match(email.text, /Name: Jane Doe/)
    assert.match(email.text, /Email Address: jane@example.com/)
    assert.match(email.text, /How can I help you\?: We need a team\./)
    assert.match(email.text, /What service are you interested in\?: QA & Testing/)
    assert.match(email.text, new RegExp(`business_unit: ${BUSINESS_UNIT}`))
    assert.match(email.text, /Page: https:\/\/www\.oliant\.io\/schedule-a-call\?ref=home/)
    assert.match(email.text, /Submitted: 2026-11-21T18:00:00.000Z/)
    assert.doesNotMatch(email.text, new RegExp(HONEYPOT_FIELD))
  })

  it("splits the schedule name and omits a missing lastname", async () => {
    const full: HubSpotSubmission[] = []
    await handleSchedule(
      post(
        "http://local/api/forms/schedule-a-call",
        ready({
          name: "  Jane   Middle Doe  ",
          email: "jane@example.com",
          message: "We need a team.",
          topic: "QA & Testing",
        }),
      ),
      now,
      acceptedHubSpot(full),
    )
    assert.equal(full[0]?.fields.find((field) => field.name === "firstname")?.value, "Jane")
    assert.equal(full[0]?.fields.find((field) => field.name === "lastname")?.value, "Middle Doe")

    const given: HubSpotSubmission[] = []
    await handleSchedule(
      post(
        "http://local/api/forms/schedule-a-call",
        ready({ name: " Jane ", email: "jane@example.com", message: "We need a team." }),
      ),
      now,
      acceptedHubSpot(given),
    )
    assert.equal(given[0]?.fields.find((field) => field.name === "firstname")?.value, "Jane")
    assert.equal(given[0]?.fields.some((field) => field.name === "lastname"), false)
  })

  it("uses the email in the subject when the name is blank", async () => {
    const sent: FormEmail[] = []
    await handleSchedule(
      post(
        "http://local/api/forms/schedule-a-call",
        ready({ name: "  ", email: "jane@example.com", message: "Hello" }),
      ),
      now,
      async (message) => {
        sent.push(message)
      },
    )
    assert.equal(sent[0].subject, `[oliant.io] ${formNames.schedule} — jane@example.com`)
  })

  it("keeps newlines out of the subject", async () => {
    const sent: FormEmail[] = []
    await handleSchedule(
      post(
        "http://local/api/forms/schedule-a-call",
        ready({ name: "Jane\r\nBcc: x", email: "jane@example.com", message: "Hello" }),
      ),
      now,
      async (message) => {
        sent.push(message)
      },
    )
    assert.equal(sent[0].subject.includes("\n"), false)
    assert.equal(sent[0].subject.includes("\r"), false)
  })
})

function contactPayload(extra: Record<string, unknown> = {}) {
  return ready({
    name: "Jane Doe",
    email: "jane@example.com",
    company: "Acme",
    leadNeed: "engineering_project",
    message: "We need a team for a new product.",
    consent: true,
    pageUrl: "https://www.oliant.io/contact-us",
    ...extra,
  })
}

const stubbedEnv = new Map<string, string | undefined>()

function stubEnv(name: string, value: string | undefined) {
  if (!stubbedEnv.has(name)) stubbedEnv.set(name, process.env[name])
  if (value === undefined) delete process.env[name]
  else process.env[name] = value
}

function unstubAllEnvs() {
  for (const [name, value] of stubbedEnv) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
  stubbedEnv.clear()
}

describe("contact us", { concurrency: 1 }, () => {
  afterEach(() => {
    unstubAllEnvs()
  })

  it("returns field errors and does not send when the email is invalid", async () => {
    const sent: FormEmail[] = []
    const response = await handleContact(
      post("http://local/api/forms/contact-us", contactPayload({ email: "not-an-email" })),
      now,
      async (message) => {
        sent.push(message)
      },
    )
    const body = await response.json()
    assert.equal(response.status, 400)
    assert.equal(body.message, FORM_ERROR)
    assert.match(body.fieldErrors.email, /email/i)
    assert.equal(sent.length, 0)
  })

  it("requires a name, a need, consent, and a message of at least 20 characters", async () => {
    const response = await handleContact(
      post(
        "http://local/api/forms/contact-us",
        contactPayload({ name: "  ", leadNeed: "", message: "a".repeat(19), consent: false }),
      ),
      now,
      async () => {},
    )
    const body = await response.json()
    assert.equal(response.status, 400)
    assert.match(body.fieldErrors.name, /required/i)
    assert.match(body.fieldErrors.leadNeed, /help with/i)
    assert.match(body.fieldErrors.message, /20/)
    assert.match(body.fieldErrors.consent, /Privacy Policy/)
  })

  it("rejects a message over 2000 characters and ignores the retired topic field", async () => {
    const tooLong = await handleContact(
      post(
        "http://local/api/forms/contact-us",
        contactPayload({ topic: "Spam", message: "a".repeat(2001) }),
      ),
      now,
      async () => {},
    )
    const tooLongBody = await tooLong.json()
    assert.equal(tooLongBody.fieldErrors.topic, undefined)
    assert.match(tooLongBody.fieldErrors.message, /2000/)

    const sent: FormEmail[] = []
    const ignored = await handleContact(
      post("http://local/api/forms/contact-us", contactPayload({ topic: "Spam" })),
      now,
      async (message) => {
        sent.push(message)
      },
    )
    assert.equal(ignored.status, 200)
    assert.doesNotMatch(sent[0]?.text ?? "", /What can we help with/)
  })

  it("allows a blank company and emails every labeled field", async () => {
    const sent: FormEmail[] = []
    const response = await handleContact(
      post(
        "http://local/api/forms/contact-us",
        contactPayload({
          company: undefined,
          pageUrl: "https://www.oliant.io/contact-us",
        }),
      ),
      now,
      async (message) => {
        sent.push(message)
      },
    )
    assert.equal(response.status, 200)
    assert.equal(sent.length, 1)
    const email = sent[0]
    assert.equal(email.replyTo, "jane@example.com")
    assert.equal(email.subject, "[oliant.io] Contact: Engineering project (web, MVP, custom) — Jane Doe")
    assert.match(email.text, /Name: Jane Doe/)
    assert.match(email.text, /Work email: jane@example.com/)
    assert.match(email.text, /Company: \n/)
    assert.match(email.text, /What would you like help with\?: Engineering project \(web, MVP, custom\)/)
    assert.match(email.text, /lead_need: engineering_project/)
    assert.match(email.text, new RegExp(`business_unit: ${BUSINESS_UNIT}`))
    assert.doesNotMatch(email.text, /AI Automation & Operations/)
    assert.doesNotMatch(email.text, /What can we help with/)
    assert.match(email.text, /Message: We need a team for a new product\./)
    assert.match(email.text, /Consent: Yes/)
    assert.match(email.text, /Page: https:\/\/www\.oliant\.io\/contact-us/)
    assert.match(email.text, /Submitted: 2026-11-21T18:00:00.000Z/)
    assert.doesNotMatch(email.text, new RegExp(HONEYPOT_FIELD))
  })

  it("keeps newlines out of the subject", async () => {
    const sent: FormEmail[] = []
    await handleContact(
      post(
        "http://local/api/forms/contact-us",
        contactPayload({ name: "Jane\r\nBcc: x" }),
      ),
      now,
      async (message) => {
        sent.push(message)
      },
    )
    assert.equal(sent[0].subject.includes("\n"), false)
    assert.equal(sent[0].subject.includes("\r"), false)
    assert.equal(sent[0].subject, `[oliant.io] Contact: Engineering project (web, MVP, custom) — Jane Bcc: x`)
  })

  it("stores a honeypot hit and does not email, classify, or call HubSpot", async () => {
    await expectHeld(
      (delivery, deps) =>
        handleContact(
          post(
            "http://local/api/forms/contact-us",
            contactPayload({ [HONEYPOT_FIELD]: "http://spam.test", startedAt: now }),
          ),
          now,
          delivery,
          deps,
        ),
      "/api/forms/contact-us",
      "honeypot",
      "honeypot",
      (row) => {
        assert.equal(row.form, "contact")
        assert.equal(row.name, "Jane Doe")
        assert.equal(row.email, "jane@example.com")
        assert.equal(row.company, "Acme")
        assert.equal(row.leadNeed, "engineering_project")
        assert.equal(row.message, "We need a team for a new product.")
        assert.equal(row.page, "https://www.oliant.io/contact-us")
        assert.equal(JSON.stringify(row).includes("spam.test"), false)
      },
    )
  })

  it("returns the form error when email sending fails", async () => {
    const response = await handleContact(
      post("http://local/api/forms/contact-us", contactPayload()),
      now,
      async () => {
        throw new Error("mailbox down")
      },
    )
    const body = await response.json()
    assert.equal(response.status, 500)
    assert.equal(body.message, FORM_ERROR)
    assert.deepEqual(body.fieldErrors, {})
  })

  it("sends business_unit and lead_need to HubSpot and does not email", async () => {
    const submissions: HubSpotSubmission[] = []
    const emails: FormEmail[] = []
    const response = await handleContact(
      post(
        "http://local/api/forms/contact-us",
        contactPayload({
          leadNeed: "automate_workflow",
          utm_source: "google",
          utm_medium: "cpc",
          utm_campaign: "spring",
          pageName: "Contact Us",
        }),
        "203.0.113.77",
        { cookie: "hubspotutk=0123456789abcdef0123456789abcdef" },
      ),
      now,
      acceptedHubSpot(submissions, emails),
    )
    assert.equal(response.status, 200)
    assert.equal(emails.length, 0)
    const submission = submissions[0]
    assert.ok(submission)
    assert.equal(submission.fields.find((field) => field.name === "business_unit")?.value, "ai_automation")
    assert.equal(submission.fields.find((field) => field.name === "lead_need")?.value, "automate_workflow")
    assert.equal(submission.fields.find((field) => field.name === "firstname")?.value, "Jane")
    assert.equal(submission.fields.find((field) => field.name === "lastname")?.value, "Doe")
    assert.equal(submission.fields.find((field) => field.name === "utm_source")?.value, "google")
    assert.equal(submission.fields.find((field) => field.name === "utm_campaign")?.value, "spring")
    assert.equal(submission.fields.some((field) => field.value === "AI Automation & Operations"), false)
    assert.equal(submission.fields.some((field) => field.name === "topic"), false)
    assert.equal(submission.context.hutk, "0123456789abcdef0123456789abcdef")
    assert.equal(submission.context.pageUri, "https://www.oliant.io/contact-us")
    assert.equal(submission.context.pageName, "Contact Us")
  })

  it("posts business_unit as ai_automation with no HTML escaping", async () => {
    stubEnv("HUBSPOT_FORM_CONTACT", "e2e73fb7-0595-4080-81de-6987ee26827e")
    const bodies: string[] = []
    const write = console.info
    console.info = () => {}
    try {
      const response = await handleContact(
        post(
          "http://local/api/forms/contact-us",
          contactPayload({ leadNeed: "engineering_project", company: "A &amp; B" }),
        ),
        now,
        {
          submitHubSpot: (submission) =>
            submitHubSpotForm(submission, readHubSpotConfig({ NODE_ENV: "test" }), async (_url, init) => {
              bodies.push(String(init?.body ?? ""))
              return Response.json({ inlineMessage: "" })
            }),
        },
      )
      assert.equal(response.status, 200)
      const raw = bodies[0] ?? ""
      const payload = JSON.parse(raw) as {
        fields: { objectTypeId: string; name: string; value: string }[]
      }
      assert.deepEqual(payload.fields, [
        { objectTypeId: "0-1", name: "email", value: "jane@example.com" },
        { objectTypeId: "0-1", name: "firstname", value: "Jane" },
        { objectTypeId: "0-1", name: "lastname", value: "Doe" },
        { objectTypeId: "0-1", name: "company", value: "A & B" },
        { objectTypeId: "0-1", name: "message", value: "We need a team for a new product." },
        { objectTypeId: "0-1", name: "business_unit", value: "ai_automation" },
        { objectTypeId: "0-1", name: "lead_need", value: "engineering_project" },
      ])
      assert.equal(raw.includes("&amp;"), false)
      assert.equal(raw.includes("AI Automation"), false)
    } finally {
      console.info = write
    }
  })

  it("resolves the contact form id from HUBSPOT_FORM_CONTACT", async () => {
    const formId = "11111111-1111-4111-8111-111111111111"
    stubEnv("HUBSPOT_FORM_CONTACT", `  "${formId}"  `)
    assert.equal(contactFormId(), formId)

    stubEnv("HUBSPOT_FORM_CONTACT", undefined)
    assert.equal(contactFormId(), "")

    stubEnv("HUBSPOT_FORM_CONTACT", formId)
    const submissions: HubSpotSubmission[] = []
    const response = await handleContact(
      post("http://local/api/forms/contact-us", contactPayload()),
      now,
      acceptedHubSpot(submissions),
    )
    assert.equal(response.status, 200)
    assert.equal(submissions[0]?.formGuid, formId)
    assert.equal(submissions[0]?.formIdEnv, "HUBSPOT_FORM_CONTACT")

    const posted = "e2e73fb7-0595-4080-81de-6987ee26827e"
    stubEnv("HUBSPOT_FORM_CONTACT", posted)
    const urls: string[] = []
    const info: string[] = []
    const write = console.info
    console.info = (...args: unknown[]) => {
      info.push(args.map(String).join(" "))
    }
    try {
      const logged = await handleContact(post("http://local/api/forms/contact-us", contactPayload()), now, {
        submitHubSpot: (submission) => {
          assert.equal(submission.formGuid, posted)
          assert.equal(submission.formIdEnv, "HUBSPOT_FORM_CONTACT")
          return submitHubSpotForm(submission, readHubSpotConfig({ NODE_ENV: "test" }), async (url) => {
            urls.push(String(url))
            return Response.json({ inlineMessage: "" })
          })
        },
      })
      assert.equal(logged.status, 200)
      assert.deepEqual(urls, [
        `https://api-na2.hsforms.com/submissions/v3/integration/submit/246357902/${posted}`,
      ])
      assert.deepEqual(
        info.filter((line) => line.startsWith("hubspot ")),
        ["hubspot submit ok status=200 form=…26827e host=https://api-na2.hsforms.com"],
      )
      assert.equal(info.some((line) => line.includes("jane@example.com") || line.includes("Jane Doe")), false)
    } finally {
      console.info = write
    }
  })

  it("emails the lead when HubSpot returns a non-JSON 200", async () => {
    stubEnv("HUBSPOT_FORM_CONTACT", "e2e73fb7-0595-4080-81de-6987ee26827e")
    const emails: FormEmail[] = []
    const logged: string[] = []
    const write = console.error
    console.error = (...args: unknown[]) => {
      logged.push(args.map(String).join(" "))
    }
    try {
      const response = await handleContact(post("http://local/api/forms/contact-us", contactPayload()), now, {
        submitHubSpot: (submission) =>
          submitHubSpotForm(submission, readHubSpotConfig({ NODE_ENV: "test" }), async () => {
            return new Response("<html>blocked</html>", { status: 200 })
          }),
        sendEmail: async (message) => {
          emails.push(message)
        },
      })
      assert.equal(response.status, 200)
      assert.equal(emails.length, 1)
      const hubspotLog = logged.find((line) => line.includes("hubspot submit failed"))
      assert.ok(hubspotLog)
      assert.match(hubspotLog, /status=200 /)
      assert.match(hubspotLog, /body=<html>blocked<\/html>/)
      assert.equal(logged.some((line) => line.includes("jane@example.com")), false)
    } finally {
      console.error = write
    }
  })

  it("emails the lead when HUBSPOT_FORM_CONTACT is missing", async () => {
    stubEnv("HUBSPOT_FORM_CONTACT", undefined)
    const emails: FormEmail[] = []
    const logged: string[] = []
    const write = console.error
    console.error = (...args: unknown[]) => {
      logged.push(args.map(String).join(" "))
    }
    try {
      const response = await handleContact(
        post("http://local/api/forms/contact-us", contactPayload()),
        now,
        {
          submitHubSpot: async (submission) => {
            assert.equal(submission.formIdEnv, "HUBSPOT_FORM_CONTACT")
            assert.equal(submission.formGuid, "")
            return submitHubSpotForm(submission, { portalId: "246357902", region: "na2" }, async () => {
              throw new Error("HubSpot was called without a form id")
            })
          },
          sendEmail: async (message) => {
            emails.push(message)
          },
        },
      )
      assert.equal(response.status, 200)
      assert.equal(emails.length, 1)
      assert.match(logged.join("\n"), /Missing HubSpot form id: HUBSPOT_FORM_CONTACT is missing/)
    } finally {
      console.error = write
    }
  })

  it("tries HubSpot before Resend", async () => {
    const order: string[] = []
    const response = await handleContact(post("http://local/api/forms/contact-us", contactPayload()), now, {
      submitHubSpot: async () => {
        order.push("hubspot")
        return { ok: false, status: 500, message: "down" }
      },
      sendEmail: async () => {
        order.push("email")
      },
    })
    assert.equal(response.status, 200)
    assert.deepEqual(order, ["hubspot", "email"])
  })

  it("drops an oversized campaign parameter instead of rejecting the form", async () => {
    const submissions: HubSpotSubmission[] = []
    const response = await handleContact(
      post("http://local/api/forms/contact-us", contactPayload({ utm_campaign: "x".repeat(500) })),
      now,
      acceptedHubSpot(submissions),
    )
    assert.equal(response.status, 200)
    assert.equal(submissions[0]?.fields.find((field) => field.name === "utm_campaign")?.value.length, 200)
  })
})

function acceptedHubSpot(submissions: HubSpotSubmission[], emails: FormEmail[] = []) {
  return {
    submitHubSpot: async (submission: HubSpotSubmission) => {
      submissions.push(submission)
      return {
        ok: true as const,
        status: 200,
        host: "https://api-na2.hsforms.com",
        formId: submission.formGuid,
      }
    },
    sendEmail: async (message: FormEmail) => {
      emails.push(message)
    },
  }
}

async function expectHeld(
  submit: (delivery: ReturnType<typeof acceptedHubSpot>, deps: FormDeps) => Promise<Response>,
  pathname: string,
  category: "honeypot" | "blocked",
  reason: string,
  assertRow: (row: NewSubmission) => void,
) {
  const submissions: HubSpotSubmission[] = []
  const emails: FormEmail[] = []
  const saved: NewSubmission[] = []
  const logged: string[] = []
  const info: string[] = []
  const log = console.log
  const infoWrite = console.info
  console.log = (...args: unknown[]) => {
    logged.push(args.map(String).join(" "))
  }
  console.info = (...args: unknown[]) => {
    info.push(args.map(String).join(" "))
  }
  try {
    const response = await submit(acceptedHubSpot(submissions, emails), {
      save: async (row) => {
        saved.push(row)
        return { ok: true, id: "held-1" }
      },
    })
    const body = await response.json()
    assert.equal(response.status, 200)
    assert.equal(body.ok, true)
    assert.equal(body.t, 0)
    assert.equal(submissions.length, 0)
    assert.equal(emails.length, 0)
    assert.equal(saved.length, 1)
    const row = saved[0]
    assert.ok(row)
    assert.equal(row.category, category)
    assert.equal(row.reason, reason)
    assert.equal(row.confidence, null)
    assert.equal(row.model, null)
    assert.equal(row.consent, null)
    assert.equal(JSON.stringify(row).includes(HONEYPOT_FIELD), false)
    assert.equal(logged.includes(`form blocked ${reason} ${pathname}`), true)
    assert.equal(logged.some((line) => line.includes("@")), false)
    assert.equal(info.some((line) => line.startsWith("triage ")), false)
    assertRow(row)
  } finally {
    console.log = log
    console.info = infoWrite
  }
}

const newsletterEnv = {
  NODE_ENV: "test",
  HUBSPOT_NEWSLETTER_SUBSCRIPTION_ID: "  987654  ",
} as const

describe("newsletter", () => {
  it("reads a positive integer subscription id", () => {
    assert.equal(newsletterSubscriptionId(newsletterEnv), 987654)
    assert.equal(newsletterSubscriptionId({ NODE_ENV: "test" }), null)
    assert.equal(
      newsletterSubscriptionId({ NODE_ENV: "test", HUBSPOT_NEWSLETTER_SUBSCRIPTION_ID: "0" }),
      null,
    )
    assert.equal(
      newsletterSubscriptionId({ NODE_ENV: "test", HUBSPOT_NEWSLETTER_SUBSCRIPTION_ID: "12abc" }),
      null,
    )
  })

  it("requires the terms checkbox", async () => {
    const submissions: HubSpotSubmission[] = []
    const response = await handleNewsletter(
      post("http://local/api/forms/newsletter", ready({ email: "ada@example.com", terms: false })),
      now,
      acceptedHubSpot(submissions),
    )
    const body = await response.json()
    assert.equal(response.status, 400)
    assert.equal(body.fieldErrors.terms, "Please confirm you want to receive the newsletter.")
    assert.equal(submissions.length, 0)
  })

  it("submits a valid address to HubSpot with the newsletter consent", async () => {
    const submissions: HubSpotSubmission[] = []
    const emails: FormEmail[] = []
    const response = await handleNewsletter(
      post("http://local/api/forms/newsletter", ready({ email: "  Ada@Example.com  ", terms: true })),
      now,
      acceptedHubSpot(submissions, emails),
      newsletterEnv,
    )
    assert.equal(response.status, 200)
    assert.equal(emails.length, 0)
    assert.equal(submissions.length, 1)
    assert.equal(submissions[0]?.fields.find((field) => field.name === "email")?.value, "Ada@Example.com")
    assert.equal(
      submissions[0]?.fields.find((field) => field.name === "business_unit")?.value,
      BUSINESS_UNIT,
    )
    assert.deepEqual(submissions[0]?.legalConsentOptions, {
      consent: {
        consentToProcess: true,
        text: NEWSLETTER_CONSENT_TEXT,
        communications: [
          {
            value: true,
            subscriptionTypeId: 987654,
            text: NEWSLETTER_COMMUNICATION_TEXT,
          },
        ],
      },
    })
    const home = readFileSync(new URL("../../content/home.ts", import.meta.url), "utf8")
    assert.ok(home.includes(`"${NEWSLETTER_COMMUNICATION_TEXT}"`))
    assert.ok(home.includes(`"${NEWSLETTER_CONSENT_TEXT}"`))
    assert.ok(home.includes('termsLink: "Privacy Policy"'))
    assert.ok(home.includes('termsHref: "/privacy-policy"'))
    const formSource = readFileSync(
      new URL("../../components/layout/NewsletterForm.tsx", import.meta.url),
      "utf8",
    )
    assert.match(formSource, /name="terms"[\s\S]*?required[\s\S]*?defaultChecked=\{false\}/)
  })

  it("emails the signup when the subscription id is missing and does not call HubSpot", async () => {
    const submissions: HubSpotSubmission[] = []
    const emails: FormEmail[] = []
    const logged: string[] = []
    const original = console.error
    console.error = (message?: unknown) => {
      logged.push(String(message))
    }
    try {
      const response = await handleNewsletter(
        post("http://local/api/forms/newsletter", ready({ email: "ada@example.com", terms: true })),
        now,
        {
          submitHubSpot: async (submission) => {
            submissions.push(submission)
            return { ok: true as const, status: 200, host: "https://api-na2.hsforms.com", formId: "x" }
          },
          sendEmail: async (message) => {
            emails.push(message)
          },
        },
        { NODE_ENV: "test" },
      )
      assert.equal(response.status, 200)
      assert.equal(submissions.length, 0)
      assert.equal(emails.length, 1)
      assert.match(logged.join("\n"), /HUBSPOT_NEWSLETTER_SUBSCRIPTION_ID is missing/)
    } finally {
      console.error = original
    }
  })

  it("emails the signup when HubSpot fails", async () => {
    const emails: FormEmail[] = []
    const response = await handleNewsletter(
      post(
        "http://local/api/forms/newsletter",
        ready({ email: "ada@example.com", terms: true, utm_source: "footer" }),
      ),
      now,
      {
        submitHubSpot: async () => ({ ok: false as const, status: 502, message: "down" }),
        sendEmail: async (message) => {
          emails.push(message)
        },
      },
      newsletterEnv,
    )
    assert.equal(response.status, 200)
    assert.equal(emails.length, 1)
    assert.match(emails[0]?.text ?? "", /Email: ada@example.com/)
    assert.match(emails[0]?.text ?? "", /utm_source: footer/)
    assert.match(emails[0]?.text ?? "", new RegExp(`business_unit: ${BUSINESS_UNIT}`))
  })

  it("returns the form error when HubSpot and email both fail", async () => {
    const response = await handleNewsletter(
      post("http://local/api/forms/newsletter", ready({ email: "ada@example.com", terms: true })),
      now,
      {
        submitHubSpot: async () => ({ ok: false as const, status: 500, message: "down" }),
        sendEmail: async () => {
          throw new Error("mailbox down")
        },
      },
      newsletterEnv,
    )
    const body = await response.json()
    assert.equal(response.status, 500)
    assert.equal(body.message, FORM_ERROR)
    assert.deepEqual(body.fieldErrors, {})
  })
})

const accessFormId = "11111111-1111-4111-8111-111111111111"
const accessEnv = {
  NODE_ENV: "test",
  HUBSPOT_FORM_OLIANT_AI: accessFormId,
  HUBSPOT_OLIANT_AI_SUBSCRIPTION_ID: "  445566  ",
} as const

function accessPayload(extra: Record<string, unknown> = {}) {
  return ready({
    name: "Jane Doe",
    email: "jane@example.com",
    company: "Harbor Goods",
    website: "harbor.example",
    message: "How do AI assistants describe us?",
    consent: true,
    pageUrl: "https://www.oliant.io/services/digital-marketing-seo",
    pageName: "Growth Systems: Rebuild Your Funnel End to End | OLIANT",
    utm_source: "google",
    utm_medium: "cpc",
    utm_campaign: "spring",
    ...extra,
  })
}

describe("Oliant.AI early access", () => {
  it("reads the form id and a positive integer subscription id", () => {
    assert.equal(oliantAiSubscriptionId(accessEnv), 445566)
    assert.equal(oliantAiSubscriptionId({ NODE_ENV: "test" }), null)
    assert.equal(oliantAiSubscriptionId({ NODE_ENV: "test", HUBSPOT_OLIANT_AI_SUBSCRIPTION_ID: "0" }), null)
    assert.equal(
      oliantAiSubscriptionId({ NODE_ENV: "test", HUBSPOT_OLIANT_AI_SUBSCRIPTION_ID: "12abc" }),
      null,
    )
    assert.equal(oliantAiFormId({ NODE_ENV: "test", HUBSPOT_FORM_OLIANT_AI: `  "${accessFormId}"  ` }), accessFormId)
    assert.equal(oliantAiFormId({ NODE_ENV: "test" }), "")
  })

  it("requires consent, a company, and an http website", async () => {
    const submissions: HubSpotSubmission[] = []
    const missingConsent = await handleOliantAiAccess(
      post("http://local/api/forms/oliant-ai-access", accessPayload({ consent: false }), "203.0.113.60"),
      now,
      acceptedHubSpot(submissions),
      accessEnv,
    )
    const consentBody = await missingConsent.json()
    assert.equal(missingConsent.status, 400)
    assert.match(consentBody.fieldErrors.consent, /Oliant\.AI updates/)
    assert.equal(submissions.length, 0)

    const missingCompany = await handleOliantAiAccess(
      post("http://local/api/forms/oliant-ai-access", accessPayload({ company: "  " }), "203.0.113.61"),
      now,
      acceptedHubSpot(submissions),
      accessEnv,
    )
    const companyBody = await missingCompany.json()
    assert.equal(missingCompany.status, 400)
    assert.match(companyBody.fieldErrors.company, /required/i)

    const badSite = await handleOliantAiAccess(
      post("http://local/api/forms/oliant-ai-access", accessPayload({ website: "not a url" }), "203.0.113.62"),
      now,
      acceptedHubSpot(submissions),
      accessEnv,
    )
    const siteBody = await badSite.json()
    assert.equal(badSite.status, 400)
    assert.equal(siteBody.fieldErrors.website, "Enter a valid website URL.")

    const ftpSite = await handleOliantAiAccess(
      post(
        "http://local/api/forms/oliant-ai-access",
        accessPayload({ website: "ftp://harbor.example" }),
        "203.0.113.74",
      ),
      now,
      acceptedHubSpot(submissions),
      accessEnv,
    )
    const ftpBody = await ftpSite.json()
    assert.equal(ftpSite.status, 400)
    assert.equal(ftpBody.fieldErrors.website, "Enter a valid website URL.")

    const longQuestion = await handleOliantAiAccess(
      post(
        "http://local/api/forms/oliant-ai-access",
        accessPayload({ message: "a".repeat(501) }),
        "203.0.113.63",
      ),
      now,
      acceptedHubSpot(submissions),
      accessEnv,
    )
    const questionBody = await longQuestion.json()
    assert.equal(longQuestion.status, 400)
    assert.match(questionBody.fieldErrors.message, /500/)
    assert.equal(submissions.length, 0)
  })

  it("sends a lead to HubSpot with consent and stores the website apart from the classifier text", async () => {
    const submissions: HubSpotSubmission[] = []
    const emails: FormEmail[] = []
    const saved: NewSubmission[] = []
    let classified = ""
    const response = await handleOliantAiAccess(
      post(
        "http://local/api/forms/oliant-ai-access",
        accessPayload(),
        "203.0.113.64",
        { cookie: "hubspotutk=0123456789abcdef0123456789abcdef" },
      ),
      now,
      acceptedHubSpot(submissions, emails),
      accessEnv,
      {
        save: async (row) => {
          saved.push(row)
          return { ok: true, id: "access-1" }
        },
        classify: async (submission) => {
          classified = submission.message
          assert.equal(submission.form, "oliant_ai_access")
          return { category: "lead", confidence: null, reason: "disabled", model: null }
        },
      },
    )
    const body = await response.json()
    assert.equal(response.status, 200)
    assert.equal(body.t, 1)
    assert.equal(emails.length, 0)
    assert.equal(classified, "How do AI assistants describe us?")
    assert.equal(saved[0]?.form, "oliant_ai_access")
    assert.equal(saved[0]?.consent, true)
    assert.equal(saved[0]?.category, "lead")
    assert.match(saved[0]?.message ?? "", /Company website: https:\/\/harbor\.example/)
    assert.match(saved[0]?.message ?? "", /How do AI assistants describe us\?/)
    const submission = submissions[0]
    assert.ok(submission)
    assert.equal(submission.formGuid, accessFormId)
    assert.equal(submission.formIdEnv, "HUBSPOT_FORM_OLIANT_AI")
    assert.deepEqual(submission.fields, [
      { objectTypeId: "0-1", name: "email", value: "jane@example.com" },
      { objectTypeId: "0-1", name: "firstname", value: "Jane" },
      { objectTypeId: "0-1", name: "lastname", value: "Doe" },
      { objectTypeId: "0-1", name: "company", value: "Harbor Goods" },
      { objectTypeId: "0-1", name: "website", value: "https://harbor.example" },
      { objectTypeId: "0-1", name: "message", value: "How do AI assistants describe us?" },
      { objectTypeId: "0-1", name: "business_unit", value: BUSINESS_UNIT },
      { objectTypeId: "0-1", name: "utm_source", value: "google" },
      { objectTypeId: "0-1", name: "utm_medium", value: "cpc" },
      { objectTypeId: "0-1", name: "utm_campaign", value: "spring" },
    ])
    assert.equal(
      submission.fields.some(
        (field) => field.name === "companyWebsite" || field.name === "company_website" || field.name === "url",
      ),
      false,
    )
    assert.equal(submission.context.hutk, "0123456789abcdef0123456789abcdef")
    assert.equal(submission.context.pageUri, "https://www.oliant.io/services/digital-marketing-seo")
    assert.deepEqual(submission.legalConsentOptions, {
      consent: {
        consentToProcess: true,
        text: OLIANT_AI_ACCESS_CONSENT,
        communications: [
          {
            value: true,
            subscriptionTypeId: 445566,
            text: OLIANT_AI_ACCESS_CONSENT,
          },
        ],
      },
    })
  })

  it("prefixes https when the website scheme is missing and keeps http or https", async () => {
    const cases = [
      { website: "https://harbor.example", value: "https://harbor.example" },
      { website: "HTTP://harbor.example/about", value: "http://harbor.example/about" },
      { website: "//harbor.example", value: "https://harbor.example" },
      { website: "harbor.example:8080", value: "https://harbor.example:8080" },
    ]
    for (const [index, item] of cases.entries()) {
      const submissions: HubSpotSubmission[] = []
      const response = await handleOliantAiAccess(
        post(
          "http://local/api/forms/oliant-ai-access",
          accessPayload({ website: item.website }),
          `203.0.113.${80 + index}`,
        ),
        now,
        acceptedHubSpot(submissions),
        accessEnv,
        { save: async () => ({ ok: true, id: `access-scheme-${index}` }) },
      )
      assert.equal(response.status, 200)
      assert.deepEqual(
        submissions[0]?.fields.find((field) => field.name === "website"),
        { objectTypeId: "0-1", name: "website", value: item.value },
      )
      assert.deepEqual(
        submissions[0]?.fields.find((field) => field.name === "message"),
        { objectTypeId: "0-1", name: "message", value: "How do AI assistants describe us?" },
      )
    }
  })

  it("omits an empty question from HubSpot and still accepts the signup", async () => {
    const submissions: HubSpotSubmission[] = []
    const response = await handleOliantAiAccess(
      post("http://local/api/forms/oliant-ai-access", accessPayload({ message: "   " }), "203.0.113.65"),
      now,
      acceptedHubSpot(submissions),
      accessEnv,
      {
        save: async (row) => {
          assert.equal(row.message, "Company website: https://harbor.example")
          return { ok: true, id: "access-empty" }
        },
        classify: async (submission) => {
          assert.equal(submission.message, "")
          return { category: "lead", confidence: null, reason: "disabled", model: null }
        },
      },
    )
    assert.equal(response.status, 200)
    assert.equal(submissions[0]?.fields.some((field) => field.name === "message"), false)
    assert.equal(submissions[0]?.fields.find((field) => field.name === "website")?.value, "https://harbor.example")
  })

  it("emails the signup when the form id or the subscription id is missing", async () => {
    const submissions: HubSpotSubmission[] = []
    const emails: FormEmail[] = []
    const logged: string[] = []
    const original = console.error
    console.error = (message?: unknown) => {
      logged.push(String(message))
    }
    try {
      const missingForm = await handleOliantAiAccess(
        post("http://local/api/forms/oliant-ai-access", accessPayload(), "203.0.113.66"),
        now,
        {
          submitHubSpot: async (submission) => {
            submissions.push(submission)
            return { ok: true as const, status: 200, host: "https://api-na2.hsforms.com", formId: "x" }
          },
          sendEmail: async (message) => {
            emails.push(message)
          },
        },
        { NODE_ENV: "test", HUBSPOT_OLIANT_AI_SUBSCRIPTION_ID: "445566" },
        { save: async () => ({ ok: true, id: "access-no-form" }) },
      )
      assert.equal(missingForm.status, 200)
      assert.equal(submissions.length, 0)
      assert.equal(emails.length, 1)
      assert.match(emails[0]?.text ?? "", /Company website: https:\/\/harbor\.example/)
      assert.match(emails[0]?.subject ?? "", /Oliant\.AI early access/)
      assert.match(logged.join("\n"), /HUBSPOT_FORM_OLIANT_AI is missing/)

      logged.length = 0
      const missingSubscription = await handleOliantAiAccess(
        post("http://local/api/forms/oliant-ai-access", accessPayload(), "203.0.113.67"),
        now,
        {
          submitHubSpot: async (submission) => {
            submissions.push(submission)
            return { ok: true as const, status: 200, host: "https://api-na2.hsforms.com", formId: "x" }
          },
          sendEmail: async (message) => {
            emails.push(message)
          },
        },
        { NODE_ENV: "test", HUBSPOT_FORM_OLIANT_AI: accessFormId },
        { save: async () => ({ ok: true, id: "access-no-sub" }) },
      )
      assert.equal(missingSubscription.status, 200)
      assert.equal(submissions.length, 0)
      assert.equal(emails.length, 2)
      assert.match(logged.join("\n"), /HUBSPOT_OLIANT_AI_SUBSCRIPTION_ID is missing/)
    } finally {
      console.error = original
    }
  })

  it("replies to a vendor pitch and stores spam without calling HubSpot", async () => {
    const hubspot: string[] = []
    const sent: string[] = []
    const vendor = await handleOliantAiAccess(
      post(
        "http://local/api/forms/oliant-ai-access",
        accessPayload({
          message: "We are an SEO agency asking to resell AI visibility services to Oliant.",
        }),
        "203.0.113.68",
      ),
      now,
      {
        submitHubSpot: async () => {
          hubspot.push("hubspot")
          return { ok: true as const, status: 200, host: "h", formId: "f" }
        },
        sendEmail: async () => {
          hubspot.push("email")
        },
      },
      { ...accessEnv, TRIAGE_REPLY_FROM: "Oliant <noreply@oliant.io>" },
      {
        save: async (row) => {
          assert.equal(row.form, "oliant_ai_access")
          assert.equal(row.category, "vendor_pitch")
          return { ok: true, id: "access-vendor" }
        },
        limits: async () => "allow",
        classify: async (submission) => {
          assert.equal(submission.message.includes("Company website"), false)
          return { category: "vendor_pitch", confidence: 0.96, reason: "resell", model: "m" }
        },
        sendOutbound: async (message) => {
          sent.push(message.subject)
        },
      },
    )
    assert.equal((await vendor.json()).t, 0)
    assert.deepEqual(hubspot, [])
    assert.equal(sent[0], VENDOR_SUBJECT)

    const spamSent: string[] = []
    const spamHubspot: string[] = []
    const spam = await handleOliantAiAccess(
      post("http://local/api/forms/oliant-ai-access", accessPayload(), "203.0.113.69"),
      now,
      {
        submitHubSpot: async () => {
          spamHubspot.push("hubspot")
          return { ok: true as const, status: 200, host: "h", formId: "f" }
        },
      },
      accessEnv,
      {
        save: async (row) => {
          assert.equal(row.category, "spam")
          assert.equal(row.form, "oliant_ai_access")
          return { ok: true, id: "access-spam" }
        },
        classify: async () => ({ category: "spam", confidence: 0.99, reason: "junk", model: "m" }),
        sendOutbound: async () => {
          spamSent.push("sent")
        },
      },
    )
    assert.equal((await spam.json()).t, 0)
    assert.deepEqual(spamSent, [])
    assert.deepEqual(spamHubspot, [])
  })

  it("keeps the early-access form on the Growth Systems page and off any other site", () => {
    const formSource = readFileSync(
      new URL("../../components/forms/OliantAiAccessForm.tsx", import.meta.url),
      "utf8",
    )
    assert.match(formSource, /Request early access to Oliant\.AI/)
    assert.match(formSource, /OLIANT_AI_ACCESS_CONSENT/)
    assert.match(formSource, /OLIANT_AI_ACCESS_SUCCESS/)
    assert.match(formSource, /href="\/privacy-policy"/)
    assert.match(formSource, /name="consent"[\s\S]*?required[\s\S]*?defaultChecked=\{false\}/)
    assert.match(formSource, /<Honeypot/)
    assert.match(formSource, /name="website"/)
    assert.match(formSource, /name="message"/)
    assert.equal(formSource.includes('type="url"'), false)
    assert.match(formSource, /maxLength=\{500\}/)
    assert.equal(formSource.includes("http://") || formSource.includes("https://"), false)
    assert.equal(
      OLIANT_AI_ACCESS_SUCCESS,
      "Thanks, you're on the list. We'll be in touch when a spot opens.",
    )
    assert.equal(
      OLIANT_AI_ACCESS_CONSENT,
      "I'd like to receive Oliant.AI updates and an invitation when access opens, and I accept the Privacy Policy. You can unsubscribe at any time.",
    )
    const page = readFileSync(new URL("../../content/solutions/growth-systems.md", import.meta.url), "utf8")
    assert.match(page, /signup: oliant-ai-access/)
    assert.equal(page.includes("http://") || page.includes("https://"), false)
    assert.equal(page.includes("linkLabel"), false)
    const copy = readFileSync(new URL("../../docs/stage2/COPY.md", import.meta.url), "utf8")
    assert.equal(copy.includes("OLIANT_AI_URL"), false)
  })
})

const SEEDED_SPAMMER = "v.an.ess.a.drj.ij.n.i.zhs.t.ephe.n.s@gmail.com"
const RANDOM_NAME = "XrVIlWWRLqsjosArRJPWwKR"

describe("spam checks", () => {
  it("stores a schedule honeypot hit and does not email or call HubSpot", async () => {
    await expectHeld(
      (delivery, deps) =>
        handleSchedule(
          post(
            "http://local/api/forms/schedule-a-call",
            ready({
              name: "Bot",
              email: "bot@example.com",
              message: "Buy now",
              [HONEYPOT_FIELD]: "http://spam.test",
              startedAt: now,
            }),
          ),
          now,
          delivery,
          deps,
        ),
      "/api/forms/schedule-a-call",
      "honeypot",
      "honeypot",
      (row) => {
        assert.equal(row.form, "schedule")
        assert.equal(row.name, "Bot")
        assert.equal(row.email, "bot@example.com")
        assert.equal(row.message, "Buy now")
        assert.equal(row.page, "https://www.oliant.io/schedule-a-call")
      },
    )
  })

  it("stores an Oliant.AI honeypot hit with the website and does not call HubSpot", async () => {
    await expectHeld(
      (delivery, deps) =>
        handleOliantAiAccess(
          post(
            "http://local/api/forms/oliant-ai-access",
            ready({
              name: "Bot",
              email: "bot@example.com",
              company: "Rank Ladder",
              website: "https://harbor.example",
              message: "Learn about us",
              [HONEYPOT_FIELD]: "http://spam.test",
              startedAt: now,
              pageUrl: "https://www.oliant.io/services/digital-marketing-seo",
            }),
            "203.0.113.70",
          ),
          now,
          delivery,
          accessEnv,
          deps,
        ),
      "/api/forms/oliant-ai-access",
      "honeypot",
      "honeypot",
      (row) => {
        assert.equal(row.form, "oliant_ai_access")
        assert.equal(row.name, "Bot")
        assert.match(row.message, /Company website: https:\/\/harbor\.example/)
        assert.match(row.message, /Learn about us/)
        assert.equal(JSON.stringify(row).includes("spam.test"), false)
      },
    )
  })

  it("stores a honeypot hit that fails validation", async () => {
    await expectHeld(
      (delivery, deps) =>
        handleSchedule(
          post(
            "http://local/api/forms/schedule-a-call",
            ready({
              name: "Jane",
              email: "not-an-email",
              message: "Hello",
              [HONEYPOT_FIELD]: "http://spam.test",
              startedAt: now,
            }),
          ),
          now,
          delivery,
          deps,
        ),
      "/api/forms/schedule-a-call",
      "honeypot",
      "honeypot",
      (row) => {
        assert.equal(row.email, "not-an-email")
        assert.equal(row.name, "Jane")
        assert.equal(row.message, "Hello")
        assert.equal(JSON.stringify(row).includes("spam.test"), false)
      },
    )
  })

  it("stores a newsletter honeypot hit and does not call HubSpot", async () => {
    await expectHeld(
      (delivery, deps) =>
        handleNewsletter(
          post(
            "http://local/api/forms/newsletter",
            ready({
              email: "ada@example.com",
              terms: true,
              [HONEYPOT_FIELD]: "filled",
              startedAt: now,
            }),
          ),
          now,
          delivery,
          newsletterEnv,
          deps,
        ),
      "/api/forms/newsletter",
      "honeypot",
      "honeypot",
      (row) => {
        assert.equal(row.form, "newsletter")
        assert.equal(row.email, "ada@example.com")
        assert.equal(row.name, "")
        assert.equal(row.message, "")
      },
    )
  })

  it("keeps a honeypot hit as honeypot when the address is also blocklisted", async () => {
    await expectHeld(
      (delivery, deps) =>
        handleContact(
          post(
            "http://local/api/forms/contact-us",
            contactPayload({
              email: SEEDED_SPAMMER,
              [HONEYPOT_FIELD]: "http://spam.test",
              startedAt: now,
            }),
          ),
          now,
          delivery,
          {
            ...deps,
            loadBlocklist: async () => {
              throw new Error("blocklist should not be checked after a honeypot")
            },
          },
        ),
      "/api/forms/contact-us",
      "honeypot",
      "honeypot",
      (row) => {
        assert.equal(row.email, SEEDED_SPAMMER)
      },
    )
  })

  it("stores a blocklisted email as blocked and does not email, classify, or call HubSpot", async () => {
    await expectHeld(
      (delivery, deps) =>
        handleContact(
          post(
            "http://local/api/forms/contact-us",
            contactPayload({ email: "V.An.Ess.A.Drj.Ij.N.I.Zhs.T.Ephe.N.S@gmail.com", startedAt: now }),
          ),
          now,
          delivery,
          {
            ...deps,
            loadBlocklist: async () => [{ value: SEEDED_SPAMMER, type: "email" }],
          },
        ),
      "/api/forms/contact-us",
      "blocked",
      "blocklist-email",
      (row) => {
        assert.equal(row.email, "V.An.Ess.A.Drj.Ij.N.I.Zhs.T.Ephe.N.S@gmail.com")
      },
    )
  })

  it("stores a blocklisted domain as blocked before the time check", async () => {
    await expectHeld(
      (delivery, deps) =>
        handleSchedule(
          post(
            "http://local/api/forms/schedule-a-call",
            ready({
              name: "Ada Lovelace",
              email: "Ada@Spam.TEST",
              message: "Hello there",
              startedAt: now,
            }),
          ),
          now,
          delivery,
          {
            ...deps,
            loadBlocklist: async () => [{ value: "spam.test", type: "domain" }],
          },
        ),
      "/api/forms/schedule-a-call",
      "blocked",
      "blocklist-domain",
      (row) => {
        assert.equal(row.form, "schedule")
        assert.equal(row.email, "Ada@Spam.TEST")
      },
    )
  })

  it("stores an address matching a blocklist pattern as blocked", async () => {
    await expectHeld(
      (delivery, deps) =>
        handleNewsletter(
          post(
            "http://local/api/forms/newsletter",
            ready({ email: "bot99@example.com", terms: true, startedAt: now }),
          ),
          now,
          delivery,
          newsletterEnv,
          {
            ...deps,
            loadBlocklist: async () => [{ value: "^bot\\d+@", type: "pattern" }],
          },
        ),
      "/api/forms/newsletter",
      "blocked",
      "blocklist-pattern",
      (row) => {
        assert.equal(row.form, "newsletter")
        assert.equal(row.email, "bot99@example.com")
      },
    )
  })

  it("stores a dotted Gmail address as blocked", async () => {
    await expectHeld(
      (delivery, deps) =>
        handleContact(
          post(
            "http://local/api/forms/contact-us",
            contactPayload({ email: "a.b.c.d.e@gmail.com", startedAt: now }),
          ),
          now,
          delivery,
          { ...deps, loadBlocklist: async () => [] },
        ),
      "/api/forms/contact-us",
      "blocked",
      "gmail-dots",
      (row) => {
        assert.equal(row.email, "a.b.c.d.e@gmail.com")
      },
    )
  })

  it("stores a random mixed-case name as blocked", async () => {
    await expectHeld(
      (delivery, deps) =>
        handleSchedule(
          post(
            "http://local/api/forms/schedule-a-call",
            ready({
              name: `  ${RANDOM_NAME}  `,
              email: "jane@example.com",
              message: "Hello there",
              startedAt: now,
            }),
          ),
          now,
          delivery,
          { ...deps, loadBlocklist: async () => [] },
        ),
      "/api/forms/schedule-a-call",
      "blocked",
      "random-name",
      (row) => {
        assert.equal(row.name, RANDOM_NAME)
        assert.equal(row.email, "jane@example.com")
      },
    )
  })

  it("returns success when storing a honeypot hit fails", async () => {
    const submissions: HubSpotSubmission[] = []
    const emails: FormEmail[] = []
    const errors: string[] = []
    const write = console.error
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "))
    }
    try {
      const response = await handleSchedule(
        post(
          "http://local/api/forms/schedule-a-call",
          ready({
            name: "Bot",
            email: "bot@example.com",
            message: "Buy now",
            [HONEYPOT_FIELD]: "x",
            startedAt: now,
          }),
        ),
        now,
        acceptedHubSpot(submissions, emails),
        {
          save: async () => {
            throw new Error("database down")
          },
        },
      )
      const body = await response.json()
      assert.equal(response.status, 200)
      assert.equal(body.ok, true)
      assert.equal(body.t, 0)
      assert.equal(submissions.length, 0)
      assert.equal(emails.length, 0)
      assert.match(errors.join("\n"), /form store failed/)
    } finally {
      console.error = write
    }
  })

  it("lets a Gmail address with fewer than 4 dots through to HubSpot", async () => {
    const submissions: HubSpotSubmission[] = []
    const response = await handleContact(
      post("http://local/api/forms/contact-us", contactPayload({ email: "jane.doe.smith@gmail.com" })),
      now,
      acceptedHubSpot(submissions),
      { loadBlocklist: async () => [] },
    )
    const body = await response.json()
    assert.equal(response.status, 200)
    assert.equal(body.t, 1)
    assert.equal(submissions.length, 1)
    assert.equal(submissions[0]?.fields.find((field) => field.name === "email")?.value, "jane.doe.smith@gmail.com")
  })

  it("lets a long capitalized name through to HubSpot", async () => {
    const submissions: HubSpotSubmission[] = []
    const response = await handleContact(
      post("http://local/api/forms/contact-us", contactPayload({ name: "MaryAnneJohnson" })),
      now,
      acceptedHubSpot(submissions),
      { loadBlocklist: async () => [] },
    )
    const body = await response.json()
    assert.equal(response.status, 200)
    assert.equal(body.t, 1)
    assert.equal(submissions[0]?.fields.find((field) => field.name === "firstname")?.value, "MaryAnneJohnson")
  })

  it("rejects a submit that is faster than the minimum", async () => {
    const sent: FormEmail[] = []
    const response = await handleSchedule(
      post(
        "http://local/api/forms/schedule-a-call",
        ready({ name: "Jane", email: "jane@example.com", message: "Hello", startedAt: now - 500 }),
      ),
      now,
      async (message) => {
        sent.push(message)
      },
    )
    const body = await response.json()
    assert.equal(response.status, 400)
    assert.equal(body.message, FORM_ERROR)
    assert.deepEqual(body.fieldErrors, {})
    assert.equal(sent.length, 0)
  })

  it("rejects a missing or stale timestamp", async () => {
    const missing = await handleSchedule(
      post(
        "http://local/api/forms/schedule-a-call",
        ready({ name: "Jane", email: "jane@example.com", message: "Hello", startedAt: undefined }),
      ),
      now,
      async () => {},
    )
    assert.equal(missing.status, 400)

    const stale = await handleSchedule(
      post(
        "http://local/api/forms/schedule-a-call",
        ready({
          name: "Jane",
          email: "jane@example.com",
          message: "Hello",
          startedAt: now - 48 * 60 * 60 * 1000,
        }),
      ),
      now,
      async () => {},
    )
    assert.equal(stale.status, 400)
  })

  it("rate limits an address after the allowed number of posts", async () => {
    const sent: FormEmail[] = []
    const ip = "198.51.100.20"
    const payload = ready({ name: "Jane", email: "jane@example.com", message: "Hello" })
    for (let i = 0; i < RATE_LIMIT; i += 1) {
      const response = await handleSchedule(
        post("http://local/api/forms/schedule-a-call", payload, ip),
        now,
        async (message) => {
          sent.push(message)
        },
      )
      assert.equal(response.status, 200)
    }
    const blocked = await handleSchedule(
      post("http://local/api/forms/schedule-a-call", payload, ip),
      now,
      async (message) => {
        sent.push(message)
      },
    )
    assert.equal(blocked.status, 429)
    assert.equal(sent.length, RATE_LIMIT)
  })

  it("drops a javascript page url from the email body", async () => {
    const sent: FormEmail[] = []
    await handleSchedule(
      post(
        "http://local/api/forms/schedule-a-call",
        ready({
          name: "Jane",
          email: "jane@example.com",
          message: "Hello",
          pageUrl: "javascript:alert(1)",
        }),
      ),
      now,
      async (message) => {
        sent.push(message)
      },
    )
    assert.match(sent[0].text, /Page: \n/)
    assert.doesNotMatch(sent[0].text, /javascript/)
  })
})

describe("landing parameters and the meetings link", () => {
  it("keeps the first landing parameters for the session", () => {
    const stored = new Map<string, string>()
    const storage = {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => {
        stored.set(key, value)
      },
    }
    captureLandingUtm(storage, "?utm_source=google&utm_medium=cpc&utm_campaign=spring%0Ainjected")
    captureLandingUtm(storage, "?utm_source=later&utm_medium=email&utm_campaign=other")
    assert.deepEqual(readLandingUtm(storage), {
      utm_source: "google",
      utm_medium: "cpc",
      utm_campaign: "spring injected",
    })
  })

  it("accepts only an http(s) meetings link", () => {
    assert.equal(publicMeetingsUrl(undefined), "")
    assert.equal(publicMeetingsUrl("javascript:alert(1)"), "")
    assert.equal(
      publicMeetingsUrl("https://meetings-na2.hubspot.com/oliant/workflow"),
      "https://meetings-na2.hubspot.com/oliant/workflow",
    )
  })
})

describe("helpers", () => {
  it("builds the subject and accepts only http(s) page urls", () => {
    assert.equal(formSubject("Schedule a Call", "Jane"), "[oliant.io] Schedule a Call — Jane")
    assert.equal(safePageUrl("https://www.oliant.io/schedule-a-call"), "https://www.oliant.io/schedule-a-call")
    assert.equal(safePageUrl("javascript:alert(1)"), "")
  })

  it("treats an already-subscribed Campaign Monitor response as success", () => {
    assert.equal(subscriberAccepted(201, "ada@example.com"), true)
    assert.equal(subscriberAccepted(400, { Code: 201, Message: "Already subscribed" }), true)
    assert.equal(subscriberAccepted(400, { Code: 206, Message: "Is Unsubscribed" }), false)
    assert.equal(subscriberAccepted(401, { Code: 201 }), false)
  })
})
