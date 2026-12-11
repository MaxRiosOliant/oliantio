"use client"

import type { FormEvent } from "react"
import Link from "next/link"

import { FieldError, FormBanner, Honeypot, Spinner, useFormSubmit } from "@/components/forms/FormControls"
import { buttonClassName } from "@/components/ui/ButtonLink"
import { checkboxClass, checkboxMarkClass, fieldClassName } from "@/components/ui/field"
import { linkOnLightClass } from "@/components/ui/link"
import { formNames, OLIANT_AI_ACCESS_CONSENT, OLIANT_AI_ACCESS_SUCCESS } from "@/lib/forms/messages"
import { HONEYPOT_FIELD } from "@/lib/forms/spam"

const CONSENT_LINK = "Privacy Policy"
const linkAt = OLIANT_AI_ACCESS_CONSENT.indexOf(CONSENT_LINK)
const consentBefore = linkAt === -1 ? OLIANT_AI_ACCESS_CONSENT : OLIANT_AI_ACCESS_CONSENT.slice(0, linkAt)
const consentAfter = linkAt === -1 ? "" : OLIANT_AI_ACCESS_CONSENT.slice(linkAt + CONSENT_LINK.length)

const fieldClass = fieldClassName("onLight")

export function OliantAiAccessForm() {
  const { fieldErrors, sending, submit: send, banner } = useFormSubmit(formNames.oliant_ai_access)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const consent = form.querySelector<HTMLInputElement>("input[name='consent']")
    await send("/api/forms/oliant-ai-access", {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      company: String(data.get("company") ?? ""),
      website: String(data.get("website") ?? ""),
      message: String(data.get("message") ?? ""),
      consent: Boolean(consent?.checked),
      [HONEYPOT_FIELD]: String(data.get(HONEYPOT_FIELD) ?? ""),
    })
  }

  const questionDescribedBy = ["oliant-ai-question-hint", fieldErrors.message ? "oliant-ai-question-error" : ""]
    .filter(Boolean)
    .join(" ")

  return (
    <div className="mt-6">
      <h4 id="oliant-ai-access-title" className="text-lg leading-[1.1] font-bold text-balance">
        Request early access to Oliant.AI
      </h4>
      <form
        className="relative mt-6 flex min-w-0 flex-col gap-6"
        aria-labelledby="oliant-ai-access-title"
        onSubmit={onSubmit}
        noValidate
      >
        <label className="block">
          <span className="font-medium">Name</span>
          <input
            type="text"
            name="name"
            autoComplete="name"
            required
            maxLength={256}
            aria-invalid={fieldErrors.name ? true : undefined}
            aria-describedby={fieldErrors.name ? "oliant-ai-name-error" : undefined}
            className={fieldClass}
          />
          <FieldError id="oliant-ai-name-error" message={fieldErrors.name} />
        </label>
        <label className="block">
          <span className="font-medium">Work email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            maxLength={254}
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={fieldErrors.email ? "oliant-ai-email-error" : undefined}
            className={fieldClass}
          />
          <FieldError id="oliant-ai-email-error" message={fieldErrors.email} />
        </label>
        <label className="block">
          <span className="font-medium">Company</span>
          <input
            type="text"
            name="company"
            autoComplete="organization"
            required
            maxLength={256}
            aria-invalid={fieldErrors.company ? true : undefined}
            aria-describedby={fieldErrors.company ? "oliant-ai-company-error" : undefined}
            className={fieldClass}
          />
          <FieldError id="oliant-ai-company-error" message={fieldErrors.company} />
        </label>
        <label className="block">
          <span className="font-medium">Company website</span>
          <input
            type="text"
            name="website"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={2000}
            aria-invalid={fieldErrors.website ? true : undefined}
            aria-describedby={fieldErrors.website ? "oliant-ai-website-error" : undefined}
            className={fieldClass}
          />
          <FieldError id="oliant-ai-website-error" message={fieldErrors.website} />
        </label>
        <label className="block">
          <span className="font-medium">
            What would you like to learn about how AI describes your business?{" "}
            <span className="font-normal text-text-muted">(optional)</span>
          </span>
          <textarea
            name="message"
            maxLength={500}
            rows={4}
            aria-invalid={fieldErrors.message ? true : undefined}
            aria-describedby={questionDescribedBy}
            className={`${fieldClass} min-h-28 resize-y`}
          />
          <p id="oliant-ai-question-hint" className="mt-1 text-sm leading-[1.6] text-text-muted">
            Optional, 500 characters at most.
          </p>
          <FieldError id="oliant-ai-question-error" message={fieldErrors.message} />
        </label>
        <div>
          <div className="flex items-start gap-3 text-base leading-6">
            <span className="relative mt-0.5 flex size-6 shrink-0">
              <input
                id="oliant-ai-consent"
                type="checkbox"
                name="consent"
                required
                defaultChecked={false}
                aria-invalid={fieldErrors.consent ? true : undefined}
                aria-describedby={fieldErrors.consent ? "oliant-ai-consent-error" : undefined}
                className={checkboxClass}
              />
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className={checkboxMarkClass}>
                <path
                  d="m4 12.5 5 5L20 6.5"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <label htmlFor="oliant-ai-consent">
              {consentBefore}
              {linkAt === -1 ? null : (
                <Link href="/privacy-policy" className={`font-semibold whitespace-nowrap ${linkOnLightClass}`}>
                  {CONSENT_LINK}
                </Link>
              )}
              {consentAfter}
            </label>
          </div>
          <FieldError id="oliant-ai-consent-error" message={fieldErrors.consent} />
        </div>
        <div>
          <button
            type="submit"
            disabled={sending}
            aria-busy={sending}
            className={buttonClassName({ tone: "onLight", className: "gap-2" })}
          >
            {sending ? <Spinner /> : null}
            Request access
          </button>
          <FormBanner kind={banner} className="mt-4 text-base" successMessage={OLIANT_AI_ACCESS_SUCCESS} />
        </div>
        <Honeypot />
      </form>
    </div>
  )
}
