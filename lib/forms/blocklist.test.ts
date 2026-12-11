import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, it } from "node:test"

import { SHORT_RETENTION_CATEGORIES } from "../db/submissions.ts"
import {
  BLOCKLIST_ADD_USAGE,
  blockReason,
  gmailDotsBlocked,
  randomMixedNameBlocked,
  resolveBlocklistInput,
} from "./blocklist.ts"
import { droppedSubmission } from "./hold.ts"
import { HONEYPOT_FIELD } from "./spam.ts"
import type { OutboundEmail } from "./email.ts"
import {
  digestCutoff,
  honeypotDigestMessage,
  sendHoneypotDigest,
  startOfZonedDay,
  type HoneypotDigestRow,
} from "./honeypot-digest.ts"

const RANDOM_NAME = "XrVIlWWRLqsjosArRJPWwKR"
const SEEDED_SPAMMER = "v.an.ess.a.drj.ij.n.i.zhs.t.ephe.n.s@gmail.com"

const mailEnv = {
  FORM_TO_EMAIL: "hellochicago@oliant.io",
  FORM_FROM_EMAIL: "Oliant <no-reply@oliant.io>",
}

function row(createdAt: string, extra: Partial<HoneypotDigestRow> = {}): HoneypotDigestRow {
  return {
    createdAt,
    form: "contact",
    name: "Jane Doe",
    email: "jane@example.com",
    ...extra,
  }
}

describe("gmail dot rule", () => {
  it("blocks a Gmail local part with 4 or more dots", () => {
    assert.equal(gmailDotsBlocked("a.b.c.d.e@gmail.com"), true)
    assert.equal(gmailDotsBlocked("A.B.C.D.E@Gmail.com"), true)
    assert.equal(gmailDotsBlocked(`  ${SEEDED_SPAMMER}  `), true)
    assert.equal(gmailDotsBlocked("a.b.c.d.e+tag@gmail.com"), true)
    assert.equal(gmailDotsBlocked("....@gmail.com"), true)
  })

  it("leaves shorter Gmail locals and other domains alone", () => {
    assert.equal(gmailDotsBlocked("a.b.c.d@gmail.com"), false)
    assert.equal(gmailDotsBlocked("jane.doe@gmail.com"), false)
    assert.equal(gmailDotsBlocked("jane@gmail.com"), false)
    assert.equal(gmailDotsBlocked("a.b.c.d.e@googlemail.com"), false)
    assert.equal(gmailDotsBlocked("a.b.c.d.e@gmail.com.evil.test"), false)
    assert.equal(gmailDotsBlocked("a.b.c.d.e@example.com"), false)
    assert.equal(gmailDotsBlocked("not-an-email"), false)
  })
})

describe("random name rule", () => {
  it("blocks one long word of random mixed case", () => {
    assert.equal(randomMixedNameBlocked(RANDOM_NAME), true)
    assert.equal(randomMixedNameBlocked(`  ${RANDOM_NAME.slice(0, 15)}  `), true)
    assert.equal(randomMixedNameBlocked("AbCdEfGhIjKlMno"), false)
  })

  it("leaves ordinary names alone", () => {
    assert.equal(randomMixedNameBlocked(RANDOM_NAME.slice(0, 14)), false)
    assert.equal(randomMixedNameBlocked("MaryAnneJohnson"), false)
    assert.equal(randomMixedNameBlocked("AlexanderHamilton"), false)
    assert.equal(randomMixedNameBlocked("Venkatasubramanian"), false)
    assert.equal(randomMixedNameBlocked("McLaughlinJohnson"), false)
    assert.equal(randomMixedNameBlocked("MaryJoAnneSmith"), false)
    assert.equal(randomMixedNameBlocked("iPhoneDeveloperX"), false)
    assert.equal(randomMixedNameBlocked("Jane Doe"), false)
    assert.equal(randomMixedNameBlocked("johnathansmithxx"), false)
    assert.equal(randomMixedNameBlocked("JOHNATHANSMITHX"), false)
    assert.equal(randomMixedNameBlocked("XrVIlWWRLqsjos1"), false)
  })
})

describe("blocklist matching", () => {
  it("matches email, domain, and pattern, in that order", () => {
    assert.equal(
      blockReason({ email: "  Person@Example.com ", name: "Ada Lovelace" }, [
        { value: "person@example.com", type: "email" },
      ]),
      "blocklist-email",
    )
    assert.equal(
      blockReason({ email: "Ada@Spam.TEST", name: "Ada Lovelace" }, [{ value: "@Spam.TEST", type: "domain" }]),
      "blocklist-domain",
    )
    assert.equal(
      blockReason({ email: "a@mail.spam.test", name: "Ada Lovelace" }, [{ value: "spam.test", type: "domain" }]),
      null,
    )
    assert.equal(
      blockReason({ email: "bot99@example.com", name: "Ada Lovelace" }, [{ value: "^bot\\d+@", type: "pattern" }]),
      "blocklist-pattern",
    )
    assert.equal(
      blockReason({ email: "jane@example.com", name: "Ada Lovelace" }, [{ value: "^bot\\d+@", type: "pattern" }]),
      null,
    )
    assert.equal(
      blockReason({ email: "jane@example.com", name: RANDOM_NAME }, [{ value: RANDOM_NAME, type: "pattern" }]),
      "random-name",
    )
  })

  it("prefers the blocklist over a built-in rule and skips a broken pattern", () => {
    assert.equal(
      blockReason({ email: SEEDED_SPAMMER, name: "Jane Doe" }, [{ value: SEEDED_SPAMMER, type: "email" }]),
      "blocklist-email",
    )
    assert.equal(blockReason({ email: SEEDED_SPAMMER, name: "Jane Doe" }, []), "gmail-dots")
    assert.equal(
      blockReason({ email: "a.b.c.d.e@gmail.com", name: "Jane Doe" }, [{ value: "(", type: "pattern" }]),
      "gmail-dots",
    )
    assert.equal(blockReason({ email: "jane@example.com", name: "Jane Doe" }, []), null)
  })

  it("stores a dropped submission without the honeypot field", () => {
    const row = droppedSubmission(
      "contact",
      { [HONEYPOT_FIELD]: "http://spam.test", email: 12, name: "A", message: "Hello" },
      "honeypot",
      "honeypot",
    )
    assert.equal(row.email, "")
    assert.equal(row.name, "A")
    assert.equal(row.message, "Hello")
    assert.equal(row.category, "honeypot")
    assert.equal(JSON.stringify(row).includes(HONEYPOT_FIELD), false)
    assert.equal(JSON.stringify(row).includes("spam.test"), false)
  })
})

describe("blocklist:add", () => {
  it("infers email and domain, and checks an explicit type", () => {
    assert.deepEqual(resolveBlocklistInput("Person@Example.com"), {
      ok: true,
      value: "person@example.com",
      type: "email",
    })
    assert.deepEqual(resolveBlocklistInput("Example.COM"), {
      ok: true,
      value: "example.com",
      type: "domain",
    })
    assert.deepEqual(resolveBlocklistInput("@Spam.TEST", "domain"), {
      ok: true,
      value: "spam.test",
      type: "domain",
    })
    assert.deepEqual(resolveBlocklistInput("\\.ru$", "pattern"), {
      ok: true,
      value: "\\.ru$",
      type: "pattern",
    })
    assert.deepEqual(resolveBlocklistInput("person@example.com", "Email"), {
      ok: true,
      value: "person@example.com",
      type: "email",
    })
    const missing = resolveBlocklistInput("")
    assert.equal(missing.ok, false)
    if (!missing.ok) assert.match(missing.message, /blocklist:add/)
    assert.equal(resolveBlocklistInput("localhost").ok, false)
    assert.equal(resolveBlocklistInput("not-an-email", "email").ok, false)
    assert.equal(resolveBlocklistInput("person@example.com", "domain").ok, false)
    assert.equal(resolveBlocklistInput("(", "pattern").ok, false)
    assert.equal(resolveBlocklistInput("a@b.com", "nope").ok, false)
    assert.equal(resolveBlocklistInput("x".repeat(201), "pattern").ok, false)
    assert.equal(BLOCKLIST_ADD_USAGE.includes("npm run blocklist:add"), true)
  })
})

describe("honeypot digest", () => {
  it("uses the start of the current America/Chicago day as the cutoff", () => {
    assert.equal(digestCutoff(Date.parse("2026-12-11T15:00:00.000Z")).toISOString(), "2026-12-11T06:00:00.000Z")
    assert.equal(digestCutoff(Date.parse("2026-12-11T05:30:00.000Z")).toISOString(), "2026-12-10T06:00:00.000Z")
    assert.equal(startOfZonedDay(Date.parse("2026-07-11T15:00:00.000Z"), "America/Chicago").toISOString(), "2026-07-11T05:00:00.000Z")
    assert.equal(startOfZonedDay(Date.parse("2026-03-08T13:00:00.000Z"), "America/Chicago").toISOString(), "2026-03-08T06:00:00.000Z")
    assert.equal(startOfZonedDay(Date.parse("2026-11-01T15:00:00.000Z"), "America/Chicago").toISOString(), "2026-11-01T05:00:00.000Z")
  })

  it("lists time, form, name, and email, oldest first", () => {
    const message = honeypotDigestMessage(
      [
        row("2026-12-11T18:00:00.000Z", { form: "newsletter", name: "", email: "ada@example.com" }),
        row("2026-12-11T05:30:00.000Z"),
      ],
      { from: mailEnv.FORM_FROM_EMAIL, to: mailEnv.FORM_TO_EMAIL },
    )
    assert.equal(message.to, "hellochicago@oliant.io")
    assert.equal(message.from, mailEnv.FORM_FROM_EMAIL)
    assert.equal(message.replyTo, undefined)
    assert.equal(message.subject, "[oliant.io] Honeypot blocks 2026-12-10 to 2026-12-11 (2)")
    const jane = message.text.indexOf("2026-12-11T05:30:00.000Z | Contact Us | Jane Doe | jane@example.com")
    const ada = message.text.indexOf("2026-12-11T18:00:00.000Z | Newsletter | - | ada@example.com")
    assert.equal(jane > -1 && ada > jane, true)
    assert.match(message.text, /Time \(UTC\) \| Form \| Name \| Email/)
  })

  it("sends at most one digest, and only when there are rows", async () => {
    const pending = [
      row("2026-12-11T18:00:00.000Z", { name: "Later Person" }),
      row("2026-12-11T05:30:00.000Z"),
    ]
    const sent: OutboundEmail[] = []
    let released = 0
    const claim = async (cutoff: Date) => {
      assert.equal(cutoff.toISOString(), "2026-12-11T06:00:00.000Z")
      const rows = pending.splice(0, pending.length)
      return { claimedAt: rows.length > 0 ? "2026-12-11T13:15:00.000Z" : "", rows }
    }
    const first = await sendHoneypotDigest({
      now: Date.parse("2026-12-11T15:00:00.000Z"),
      env: mailEnv,
      claim,
      release: async () => {
        released += 1
      },
      send: async (message) => {
        sent.push(message)
      },
    })
    const second = await sendHoneypotDigest({
      now: Date.parse("2026-12-11T15:00:00.000Z"),
      env: mailEnv,
      claim,
      release: async () => {
        released += 1
      },
      send: async (message) => {
        sent.push(message)
      },
    })
    assert.deepEqual(first, { sent: true, count: 2 })
    assert.deepEqual(second, { sent: false, count: 0 })
    assert.equal(sent.length, 1)
    assert.equal(released, 0)
    assert.match(sent[0]?.text ?? "", /Jane Doe/)
    assert.match(sent[0]?.text ?? "", /jane@example.com/)
    assert.match(sent[0]?.subject ?? "", /2026-12-10 to 2026-12-11/)
  })

  it("does not email on a day with no honeypot rows", async () => {
    let sent = 0
    const result = await sendHoneypotDigest({
      env: {},
      claim: async () => ({ claimedAt: "", rows: [] }),
      release: async () => {
        throw new Error("release should not run")
      },
      send: async () => {
        sent += 1
      },
    })
    assert.deepEqual(result, { sent: false, count: 0 })
    assert.equal(sent, 0)
  })

  it("returns the rows when the email fails and when the from address is missing", async () => {
    const claimedAt = "2026-12-11T13:15:00.000Z"
    const releases: string[] = []
    await assert.rejects(
      () =>
        sendHoneypotDigest({
          env: mailEnv,
          claim: async () => ({ claimedAt, rows: [row("2026-12-10T18:00:00.000Z")] }),
          release: async (at) => {
            releases.push(at)
          },
          send: async () => {
            throw new Error("mailbox down")
          },
        }),
      /mailbox down/,
    )
    await assert.rejects(
      () =>
        sendHoneypotDigest({
          env: { FORM_TO_EMAIL: "hellochicago@oliant.io", FORM_FROM_EMAIL: "hello@oliant.io" },
          claim: async () => ({ claimedAt, rows: [row("2026-12-10T18:00:00.000Z")] }),
          release: async (at) => {
            releases.push(at)
          },
          send: async () => {
            throw new Error("should not send")
          },
        }),
      /FORM_TO_EMAIL or FORM_FROM_EMAIL/,
    )
    assert.deepEqual(releases, [claimedAt, claimedAt])
  })

  it("still reports the send failure when releasing the rows fails", async () => {
    const errors: string[] = []
    const write = console.error
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "))
    }
    try {
      await assert.rejects(
        () =>
          sendHoneypotDigest({
            env: mailEnv,
            claim: async () => ({
              claimedAt: "2026-12-11T13:15:00.000Z",
              rows: [row("2026-12-10T18:00:00.000Z")],
            }),
            release: async () => {
              throw new Error("database down")
            },
            send: async () => {
              throw new Error("mailbox down")
            },
          }),
        /mailbox down/,
      )
      assert.match(errors.join("\n"), /honeypot digest release failed/)
    } finally {
      console.error = write
    }
  })
})

describe("spam wiring", () => {
  it("seeds the known spammer and records honeypot and blocked categories", () => {
    const migration = readFileSync(new URL("../../db/migrations/003_form_blocklist.sql", import.meta.url), "utf8")
    assert.match(migration, new RegExp(SEEDED_SPAMMER.replaceAll(".", "\\.")))
    assert.match(migration, /'honeypot'/)
    assert.match(migration, /'blocked'/)
    const migrate = readFileSync(new URL("../../scripts/db-migrate.mts", import.meta.url), "utf8")
    assert.match(migrate, /003_form_blocklist\.sql/)
    const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as {
      scripts: Record<string, string>
    }
    assert.match(pkg.scripts["blocklist:add"] ?? "", /blocklist-add\.mts/)
    assert.match(pkg.scripts.test ?? "", /blocklist\.test\.ts/)
    const vercel = readFileSync(new URL("../../vercel.json", import.meta.url), "utf8")
    assert.match(vercel, /\/api\/cron\/form-honeypot-digest/)
    assert.match(vercel, /15 13 \* \* \*/)
    const submissions = readFileSync(new URL("../db/submissions.ts", import.meta.url), "utf8")
    const list = SHORT_RETENTION_CATEGORIES.map((category) => `'${category}'`).join(", ")
    assert.equal(submissions.includes(`category IN (${list})`), true)
    assert.equal(submissions.includes(`category NOT IN (${list})`), true)
    assert.equal(submissions.includes("category = 'honeypot'"), true)
  })
})
