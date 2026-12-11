import { blockReason, submissionIdentity, type BlocklistEntry } from "./blocklist.ts"
import { safeError } from "./redact.ts"
import { FORM_ERROR } from "./messages.ts"
import { allowIp, clientIp, honeypotFilled, timingOk } from "./spam.ts"

/**
 * `tracked` is set by form triage. `true` is a lead (`t: 1`). `false` is any
 * other stored submission (`t: 0`). Omit it for flows that are not classified.
 */
export function jsonOk(tracked?: boolean) {
  if (tracked === undefined) return Response.json({ ok: true as const })
  return Response.json({ ok: true as const, t: tracked ? (1 as const) : (0 as const) })
}

export function jsonError(status: number, fieldErrors: Record<string, string> = {}) {
  return Response.json({ ok: false as const, message: FORM_ERROR, fieldErrors }, { status })
}

export async function readJson(request: Request) {
  try {
    return await request.json()
  } catch {
    return undefined
  }
}

export type AdmitOptions = {
  loadBlocklist?: () => Promise<readonly BlocklistEntry[]>
}

export type Admission =
  | { type: "proceed"; body: unknown }
  | { type: "honeypot"; body: unknown }
  | { type: "blocked"; body: unknown; reason: string }
  | { type: "done"; response: Response }

function logBlocked(request: Request, reason: string) {
  console.log(`form blocked ${reason} ${new URL(request.url).pathname}`)
}

/** Rate limit, honeypot, blocklist, and minimum time. Honeypot and blocklist hits look like success. */
function blocked(request: Request, reason: string, response: Response): Admission {
  logBlocked(request, reason)
  return { type: "done", response }
}

export async function admit(request: Request, now = Date.now(), options: AdmitOptions = {}): Promise<Admission> {
  if (!allowIp(clientIp(request), now)) {
    return blocked(request, "rate-limit", jsonError(429))
  }

  const body = await readJson(request)
  if (honeypotFilled(body)) {
    logBlocked(request, "honeypot")
    return { type: "honeypot", body }
  }

  let entries: readonly BlocklistEntry[] = []
  if (options.loadBlocklist) {
    try {
      const loaded = await options.loadBlocklist()
      entries = Array.isArray(loaded) ? loaded : []
    } catch (error) {
      console.error(`form blocklist failed ${safeError(error)}`)
    }
  }
  const reason = blockReason(submissionIdentity(body), entries)
  if (reason) {
    logBlocked(request, reason)
    return { type: "blocked", body, reason }
  }

  if (!timingOk(body, now)) {
    return blocked(request, "timing", jsonError(400))
  }

  if (body === undefined) {
    return blocked(request, "invalid-json", jsonError(400))
  }

  return { type: "proceed", body }
}
