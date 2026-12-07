import { connection } from "next/server"

import { adminSubmissionsResponse } from "@/lib/db/submissions"

export async function GET(request: Request) {
  await connection()
  return adminSubmissionsResponse(request)
}
