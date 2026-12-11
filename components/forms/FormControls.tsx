"use client"

import { useEffect, useRef, useState } from "react"

import { trackEvent } from "@/lib/analytics"
import { FORM_ERROR, FORM_SUCCESS } from "@/lib/forms/messages"
import { HONEYPOT_FIELD } from "@/lib/forms/spam"
import { captureBrowserUtm, readBrowserUtm } from "@/lib/forms/utm"

type Status = "idle" | "sending" | "success" | "error"

export function useFormSubmit(formName: string) {
  const startedAt = useRef(0)
  const [status, setStatus] = useState<Status>("idle")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    startedAt.current = Date.now()
  }, [])

  async function submit(
    endpoint: string,
    fields: Record<string, string | boolean>,
    analytics?: Record<string, string>,
  ) {
    setStatus("sending")
    setFieldErrors({})

    try {
      captureBrowserUtm()
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...fields,
          ...readBrowserUtm(),
          startedAt: startedAt.current,
          pageUrl: window.location.href,
          pageName: document.title,
        }),
      })
      const data = (await response.json().catch(() => null)) as {
        fieldErrors?: Record<string, string>
        t?: number
      } | null
      if (!response.ok) {
        setFieldErrors(data?.fieldErrors ?? {})
        setStatus("error")
        return
      }
      setStatus("success")
      const params: Record<string, string> = { form_name: formName }
      for (const [key, value] of Object.entries(analytics ?? {})) {
        if (value) params[key] = value
      }
      if (data?.t !== 0) trackEvent("generate_lead", params)
    } catch {
      setFieldErrors({})
      setStatus("error")
    }
  }

  const banner: "success" | "error" | null =
    status === "success" ? "success" : status === "error" && Object.keys(fieldErrors).length === 0 ? "error" : null

  return { fieldErrors, sending: status === "sending", submit, banner }
}

export function Honeypot() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0">
      <input
        type="text"
        name={HONEYPOT_FIELD}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        defaultValue=""
      />
    </div>
  )
}

export function FieldError({ id, message, tone = "light" }: { id: string; message?: string; tone?: "light" | "dark" }) {
  if (!message) return null
  const color = tone === "dark" ? "text-error-on-dark" : "text-error"
  return (
    <p id={id} className={`mt-1 text-sm ${color}`}>
      {message}
    </p>
  )
}

export function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 animate-spin" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function FormBanner({
  kind,
  className = "text-base leading-[1.6]",
  tone = "light",
  successMessage = FORM_SUCCESS,
}: {
  kind: "success" | "error" | null
  className?: string
  tone?: "light" | "dark"
  successMessage?: string
}) {
  if (kind === "success") {
    return (
      <p role="status" className={className}>
        {successMessage}
      </p>
    )
  }
  if (kind === "error") {
    return (
      <p role="alert" className={`${className} ${tone === "dark" ? "text-error-on-dark" : "text-error"}`}>
        {FORM_ERROR}
      </p>
    )
  }
  return null
}
