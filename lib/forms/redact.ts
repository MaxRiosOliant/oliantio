/** One log line. Drops secrets, addresses, and newlines. */
export function logText(value: string, max = 200) {
  return value
    .replace(/sk-[A-Za-z0-9_-]+/g, "[redacted]")
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "[database]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, max)
}

export function safeError(error: unknown) {
  const message = error instanceof Error ? `${error.name}: ${error.message}` : "unknown"
  return logText(message, 300)
}

export function emailDomain(email: string) {
  const at = email.lastIndexOf("@")
  if (at < 0 || at === email.length - 1) return ""
  return email.slice(at + 1).trim().toLowerCase()
}
