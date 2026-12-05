import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  HUBSPOT_TIMEOUT_MS,
  hubspotFields,
  hubSpotFormsHost,
  hubspotutk,
  readHubSpotConfig,
  submitHubSpotForm,
  type HubSpotConfig,
  type HubSpotSubmission,
} from "./hubspot.ts"

const config: HubSpotConfig = {
  portalId: "246357902",
  region: "na2",
}

const submitUrl =
  "https://api-na2.hsforms.com/submissions/v3/integration/submit/246357902/11111111-1111-4111-8111-111111111111"

const formGuid = "11111111-1111-4111-8111-111111111111"

function submission(extra: Partial<HubSpotSubmission> = {}): HubSpotSubmission {
  return {
    formGuid,
    fields: hubspotFields([
      { name: "email", value: "ada@example.com" },
      { name: "business_unit", value: "ai_automation" },
      { name: "company", value: "  " },
    ]),
    context: { pageUri: "https://www.oliant.io/contact-us", pageName: "Contact Us" },
    ...extra,
  }
}

function jsonResponse(status: number, body: unknown) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), { status })
}

describe("HubSpot forms host", () => {
  it("uses the regional host for na2 and the reference host for na1", () => {
    assert.equal(hubSpotFormsHost("na2"), "https://api-na2.hsforms.com")
    assert.equal(hubSpotFormsHost("NA2"), "https://api-na2.hsforms.com")
    assert.equal(hubSpotFormsHost("na1"), "https://api.hsforms.com")
    assert.equal(hubSpotFormsHost(""), "https://api-na2.hsforms.com")
    assert.equal(hubSpotFormsHost("https://evil.example"), "https://api.hsforms.com")
  })

  it("waits 8 seconds and retries a 5xx once", async () => {
    assert.equal(HUBSPOT_TIMEOUT_MS, 8_000)
    const statuses = [503, 200]
    const calls: { url: string; init: RequestInit }[] = []
    const fetchImpl: typeof fetch = async (url, init) => {
      calls.push({ url: String(url), init: init ?? {} })
      const status = statuses.shift() ?? 500
      return jsonResponse(status, { message: "unavailable" })
    }

    const result = await submitHubSpotForm(submission(), config, fetchImpl)
    assert.deepEqual(result, { ok: true, status: 200 })
    assert.equal(calls.length, 2)
    assert.equal(calls[0]?.url, submitUrl)
    assert.equal(calls[0]?.init.signal instanceof AbortSignal, true)
    const headers = new Headers(calls[0]?.init.headers)
    assert.equal(headers.has("authorization"), false)
    const body = JSON.parse(String(calls[0]?.init.body)) as {
      fields: { name: string; value: string; objectTypeId: string }[]
      context: { pageUri?: string }
    }
    assert.equal(body.fields.some((field) => field.name === "company"), false)
    assert.equal(body.fields.find((field) => field.name === "business_unit")?.value, "ai_automation")
    assert.equal(body.fields[0]?.objectTypeId, "0-1")
    assert.equal(body.context.pageUri, "https://www.oliant.io/contact-us")
  })

  it("does not retry a 4xx or a redirect", async () => {
    let calls = 0
    const fetchImpl: typeof fetch = async () => {
      calls += 1
      return jsonResponse(400, {
        message: "The request is not valid",
        errors: [{ errorType: "FIELD_NOT_IN_FORM_DEFINITION", message: "business_unit" }],
      })
    }
    const rejected = await submitHubSpotForm(submission(), config, fetchImpl)
    assert.equal(rejected.ok, false)
    if (!rejected.ok) {
      assert.equal(rejected.status, 400)
      assert.match(rejected.message, /FIELD_NOT_IN_FORM_DEFINITION/)
      assert.deepEqual(rejected.errors, [
        { errorType: "FIELD_NOT_IN_FORM_DEFINITION", message: "business_unit" },
      ])
    }
    assert.equal(calls, 1)

    calls = 0
    const redirecting: typeof fetch = async () => {
      calls += 1
      return new Response(null, { status: 307, headers: { location: "https://api-na2.hsforms.com/next" } })
    }
    const redirected = await submitHubSpotForm(submission(), config, redirecting)
    assert.equal(redirected.ok, false)
    if (!redirected.ok) assert.equal(redirected.status, 307)
    assert.equal(calls, 1)
  })

  it("reads a portal id and does not require a private app token", () => {
    assert.deepEqual(
      readHubSpotConfig({
        NODE_ENV: "test",
        HUBSPOT_PORTAL_ID: "246357902",
        HUBSPOT_PRIVATE_APP_TOKEN: "ignored",
      }),
      { portalId: "246357902", region: "na2" },
    )
    assert.deepEqual(readHubSpotConfig({ NODE_ENV: "test", HUBSPOT_PRIVATE_APP_TOKEN: "ignored" }), {
      portalId: "246357902",
      region: "na2",
    })
    assert.equal(readHubSpotConfig({ NODE_ENV: "test", HUBSPOT_PORTAL_ID: "not-a-portal" }), null)
  })

  it("does not call HubSpot without a portal id or a form id", async () => {
    let calls = 0
    const fetchImpl: typeof fetch = async () => {
      calls += 1
      return jsonResponse(200, {})
    }
    const missing = await submitHubSpotForm(submission(), null, fetchImpl)
    assert.equal(missing.ok, false)
    const badId = await submitHubSpotForm(submission({ formGuid: "not-a-guid" }), config, fetchImpl)
    assert.equal(badId.ok, false)
    if (!badId.ok) assert.equal(badId.message, "Missing HubSpot form id")
    const named = await submitHubSpotForm(
      submission({ formGuid: "", formIdEnv: "HUBSPOT_FORM_CONTACT" }),
      config,
      fetchImpl,
    )
    assert.equal(named.ok, false)
    if (!named.ok) assert.equal(named.message, "Missing HubSpot form id: HUBSPOT_FORM_CONTACT is missing")
    assert.equal(calls, 0)
  })

  it("reads a hubspotutk cookie and ignores a short value", () => {
    assert.equal(
      hubspotutk("a=b; hubspotutk=0123456789abcdef0123456789abcdef; c=d"),
      "0123456789abcdef0123456789abcdef",
    )
    assert.equal(hubspotutk("hubspotutk=short"), undefined)
    assert.equal(hubspotutk(null), undefined)
  })
})
