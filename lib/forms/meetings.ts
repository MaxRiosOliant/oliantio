/** Link-out target for Schedule a call. An empty string hides the link. */
export function publicMeetingsUrl(value: string | undefined) {
  const trimmed = value?.trim() ?? ""
  if (!trimmed) return ""
  try {
    const url = new URL(trimmed)
    if (url.protocol !== "https:" && url.protocol !== "http:") return ""
    return url.toString()
  } catch {
    return ""
  }
}
