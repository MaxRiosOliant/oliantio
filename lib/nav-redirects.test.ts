import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, it } from "node:test"

import { redirects } from "../config/redirects.ts"
import { site } from "../config/site.ts"
import { scheduleTopics } from "./forms/schema.ts"

const navigation = readFileSync(new URL("../config/navigation.ts", import.meta.url), "utf8")
const seo = readFileSync(new URL("./seo.ts", import.meta.url), "utf8")
const proxy = readFileSync(new URL("../proxy.ts", import.meta.url), "utf8")

describe("navigation source", () => {
  it("links solutions, how we work, case studies, and delivery regions", () => {
    assert.match(navigation, /export const showUpcomingNav = true/)
    assert.match(navigation, /href: "\/solutions\/ai-engineering"/)
    assert.match(navigation, /href: "\/solutions\/human-operations"/)
    assert.match(navigation, /href: "\/solutions\/ai-quality"/)
    assert.match(navigation, /href: "\/how-we-work"/)
    assert.match(navigation, /href: "\/case-studies"/)
    assert.match(navigation, /href: "\/delivery-regions"/)
  })

  it("drops staff augmentation, Odoo, and the partner menu label", () => {
    assert.equal(navigation.includes("staff-augmentation"), false)
    assert.equal(navigation.includes('"Odoo"'), false)
    assert.equal(navigation.includes('label: "Google Cloud Partner"'), false)
    assert.match(navigation, /Engineering capabilities/)
    assert.match(navigation, /label: "QA & testing", href: "\/services\/qa"/)
    assert.equal(navigation.includes("Digital marketing & SEO"), false)
    assert.match(
      navigation,
      /label: "Growth Systems", href: "\/services\/digital-marketing-seo"/,
    )
    assert.match(navigation, /title: "Resources"/)
    assert.equal(navigation.includes('title: "Insights"'), false)
  })

  it("uses the workflow review button and the approved footer lines", () => {
    assert.match(navigation, /label: "Book a workflow review"/)
    assert.match(navigation, /href: "\/contact-us"/)
    assert.match(
      navigation,
      /OLIANT is a registered partner in the Google Cloud Partner Network/,
    )
    assert.match(
      navigation,
      /Part of Oliant\. For distributed QA operations, visit /,
    )
    assert.match(navigation, /linkLabel: "Oliant\.com"/)
    assert.match(navigation, /\$\{site\.oliantCom\}\/\?utm_source=oliant\.io&utm_medium=referral&utm_campaign=oliant-family/)
    const site = readFileSync(new URL("../config/site.ts", import.meta.url), "utf8")
    assert.match(site, /oliantCom: "https:\/\/www\.oliant\.com"/)
  })
})

describe("redirects", () => {
  it("sends each retired path to a page that is not itself a redirect", () => {
    const staff = redirects.find((item) => item.source === "/services/staff-augmentation")
    assert.ok(staff)
    assert.equal(staff.destination, "/how-we-work")
    const sources = new Set(redirects.map((item) => item.source))
    for (const item of redirects) {
      assert.equal(item.permanent, true)
      assert.equal(sources.has(item.destination), false, item.source)
    }
  })

  it("sends retired Webflow URLs to the final destination", () => {
    const expected = new Map<string, string>([
      ["/home", "/"],
      ["/home/", "/"],
      ["/oliant-factorial", site.careersUrl],
      ["/oliant-factorial/", site.careersUrl],
      ["/oliant-factorial/latam", site.careersUrl],
      ["/oliant-factorial/latam/", site.careersUrl],
    ])
    for (const [source, destination] of expected) {
      const item = redirects.find((entry) => entry.source === source)
      assert.ok(item, source)
      assert.equal(item.destination, destination)
      assert.equal(item.destination === source, false)
    }
  })

  it("lists every redirect in the proxy and answers 301", () => {
    assert.match(proxy, /NextResponse\.redirect\(url, 301\)/)
    assert.equal(proxy.includes("307"), false)
    assert.match(proxy, /NextResponse\.redirect\(url, 308\)/)
    for (const item of redirects) {
      assert.equal(proxy.includes(`"${item.source}"`), true, item.source)
    }
  })
})

describe("organization json-ld", () => {
  it("names Oliant LLC and includes oliant.com with the social profiles", () => {
    assert.match(seo, /name: "OLIANT"/)
    assert.match(seo, /legalName: "Oliant LLC"/)
    assert.match(seo, /url: site\.url/)
    assert.match(seo, /site\.oliantCom/)
    assert.match(seo, /site\.social\.linkedin/)
  })
})

describe("schedule topics", () => {
  it("matches the schedule page and leaves out staff augmentation", () => {
    const page = readFileSync(
      new URL("../content/pages/schedule-a-call.mdx", import.meta.url),
      "utf8",
    )
    const listed = page.match(/topics=\{\[([^\]]+)\]\}/)?.[1]
    assert.ok(listed)
    const topics = [...listed.matchAll(/"([^"]+)"/g)].map((match) => match[1])
    assert.deepEqual(topics, [...scheduleTopics])
  })
})
