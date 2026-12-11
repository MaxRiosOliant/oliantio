import { connection } from "next/server"

import { cronAuthorized } from "@/lib/db/submissions"
import { sendHoneypotDigest } from "@/lib/forms/honeypot-digest"
import { safeError } from "@/lib/forms/redact"

export async function GET(request: Request) {
  await connection()
  if (!cronAuthorized(request)) return Response.json({ ok: false }, { status: 401 })
  try {
    const result = await sendHoneypotDigest()
    return Response.json({ ok: true, sent: result.sent, count: result.count })
  } catch (error) {
    console.error(`honeypot digest failed ${safeError(error)}`)
    return Response.json({ ok: false }, { status: 500 })
  }
}
