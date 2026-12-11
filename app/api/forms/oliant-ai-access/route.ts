import { POST as handleOliantAiAccess } from "@/lib/forms/oliant-ai-access"

export function POST(request: Request) {
  return handleOliantAiAccess(request)
}
