import { connection } from "next/server"

import { cronAuthorized, deleteExpiredSubmissions } from "@/lib/db/submissions"
import { safeError } from "@/lib/forms/redact"

export async function GET(request: Request) {
  await connection()
  if (!cronAuthorized(request)) return Response.json({ ok: false }, { status: 401 })
  try {
    const result = await deleteExpiredSubmissions()
    return Response.json({ ok: true, spamDeleted: result.spamDeleted, deleted: result.deleted })
  } catch (error) {
    console.error(`form retention failed ${safeError(error)}`)
    return Response.json({ ok: false }, { status: 500 })
  }
}
