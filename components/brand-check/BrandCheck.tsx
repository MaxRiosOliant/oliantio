import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"

import { ContrastTable } from "@/components/brand-check/ContrastTable"
import { FieldError } from "@/components/forms/FormControls"
import { Logo } from "@/components/layout/Logo"
import { CtaBand } from "@/components/sections/CtaBand"
import { buttonClassName, type ButtonState } from "@/components/ui/ButtonLink"
import { Eyebrow, eyebrowClass } from "@/components/ui/Eyebrow"
import { fieldClassName, fieldLabelClass } from "@/components/ui/field"
import { GradientAccent } from "@/components/ui/GradientAccent"
import { linkOnInkClass, linkOnLightClass } from "@/components/ui/link"
import { Section } from "@/components/ui/Section"
import { TextCard } from "@/components/ui/TextCard"

const columns = [
  { id: "white", label: "White", note: "Page background", className: "bg-white text-ink", onInk: false },
  { id: "mist", label: "Mist", note: "Light section", className: "bg-mist text-ink", onInk: false },
  { id: "ink", label: "Ink", note: "Dark section", className: "bg-ink text-white", onInk: true },
] as const

const montserratWeights = [
  ["font-normal", "400"],
  ["font-medium", "500"],
  ["font-semibold", "600"],
  ["font-bold", "700"],
  ["font-black", "900"],
] as const

const buttonStates: ButtonState[] = ["default", "hover", "focus", "pressed", "disabled"]

const lockups = [
  { src: "/brand/oliant-horizontal.svg", alt: "OLIANT horizontal lockup", width: 909, height: 278, className: "h-12 w-auto max-w-full", on: "light" },
  { src: "/brand/oliant-horizontal-on-dark.svg", alt: "OLIANT horizontal lockup with white wordmark", width: 909, height: 278, className: "h-12 w-auto max-w-full", on: "ink" },
  { src: "/brand/oliant-stacked.svg", alt: "OLIANT stacked lockup", width: 758, height: 783, className: "h-36 w-auto max-w-full", on: "light" },
  { src: "/brand/oliant-stacked-on-dark.svg", alt: "OLIANT stacked lockup with white wordmark", width: 758, height: 781, className: "h-36 w-auto max-w-full", on: "ink" },
  { src: "/brand/oliant-isotype.svg", alt: "OLIANT colour isotype", width: 608, height: 608, className: "size-24", on: "both" },
  { src: "/brand/oliant-isotype-white.svg", alt: "OLIANT white isotype", width: 608, height: 608, className: "size-24", on: "ink" },
  { src: "/brand/oliant-isotype-black.svg", alt: "OLIANT black isotype", width: 608, height: 608, className: "size-24", on: "light" },
] as const

function Specimen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-10">
      <h3 className={`${eyebrowClass} mb-4`}>{title}</h3>
      {children}
    </div>
  )
}

export function BrandCheck() {
  return (
    <main className="bg-white text-ink">
      <div className="site-container py-12">
        <h1 className="trim-display font-display text-[clamp(2.375rem,2.053571rem+1.607143vw,3.5rem)] leading-none font-black tracking-[-0.03em]">
          Brand check
        </h1>
        <p className="mt-4 max-w-[66ch] text-lg leading-[1.6]">
          Preview and local only. Swatches, type, and components use the brand tokens.
        </p>
        <div className="mt-12">
          <ContrastTable />
        </div>
      </div>

      <div className="site-container pb-16">
        <div className="grid items-start gap-4 min-[820px]:grid-cols-3">
          {columns.map((column) => {
            const tone = column.onInk ? "onDark" : "onLight"
            const linkClass = column.onInk ? linkOnInkClass : linkOnLightClass
            const caption = column.onInk ? "text-green-200" : "text-text-muted"
            return (
              <section key={column.id} className={`${column.className} p-4 min-[820px]:p-6`}>
                <h2 className="trim-text text-[length:var(--size-2rem)] leading-none font-bold tracking-[-0.03em]">
                  {column.label}
                </h2>
                <p className={`mt-2 text-sm leading-[1.6] ${caption}`}>{column.note}</p>

                <Specimen title="Type">
                  <p className="trim-display font-display text-[clamp(2.375rem,2rem+1vw,3.5rem)] leading-none font-black">
                    Heading
                  </p>
                  <p className="mt-3 text-[clamp(2rem,1.857143rem+0.714286vw,2.5rem)] leading-none font-bold">
                    Section heading
                  </p>
                  <p className="mt-3 text-xl leading-[1.1] font-bold">Card heading</p>
                  <p className="mt-3 text-lg leading-[1.6]">Body copy at 18px with line height 1.6.</p>
                  <p className="mt-3 text-base leading-[1.6]">Body copy at 16px with line height 1.6.</p>
                  <Eyebrow className="mt-3" tone={column.onInk ? "ink" : "light"}>
                    Eyebrow
                  </Eyebrow>
                  <p className={`mt-3 text-sm leading-[1.6] ${caption}`}>Small text at 14px.</p>
                  <div className="mt-6 space-y-2 text-base leading-[1.6]">
                    {montserratWeights.map(([weight, label]) => (
                      <p key={label} className={`font-sans ${weight}`}>
                        Montserrat {label}
                      </p>
                    ))}
                    <p className="font-eyebrow text-sm font-light">Montserrat Alternates 300</p>
                    <p className="font-display text-2xl leading-none font-black">Montserrat Alternates 900</p>
                  </div>
                </Specimen>

                <Specimen title="Buttons">
                  <div className="space-y-6">
                    {(
                      [
                        { label: "Primary", variant: "primary" as const },
                        { label: "Secondary", variant: "secondary" as const },
                      ]
                    ).map((spec) => (
                      <div key={spec.label}>
                        <p className={`mb-3 text-sm leading-[1.6] ${caption}`}>{spec.label}</p>
                        <div className="flex flex-col items-start gap-3">
                          {buttonStates.map((state) => (
                            <div key={state}>
                              <p className={`mb-1 text-sm leading-[1.6] capitalize ${caption}`}>{state}</p>
                              <button
                                type="button"
                                disabled={state === "disabled"}
                                className={buttonClassName({
                                  variant: spec.variant,
                                  tone,
                                  state,
                                })}
                              >
                                {spec.label}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </Specimen>

                <Specimen title="Links">
                  <div className="flex flex-col items-start gap-3 text-base leading-[1.6]">
                    <Link href="/contact-us" className={linkClass}>
                      Text link
                    </Link>
                  </div>
                </Specimen>

                <Specimen title="Text card">
                  <TextCard title="Text card" href="/contact-us" linkLabel="Talk to us">
                    A title, a short explanation, and a link.
                  </TextCard>
                </Specimen>

                <Specimen title="Section">
                  <Section tone={column.id} contained={false} className="!px-0 !py-6">
                    <Eyebrow tone={column.onInk ? "ink" : "light"}>Section</Eyebrow>
                    <h3 className="trim-text mt-3 text-[clamp(2rem,1.857143rem+0.714286vw,2.5rem)] leading-none font-bold tracking-[-0.03em]">
                      Section heading
                    </h3>
                    <p className="mt-4 max-w-[40ch] text-base leading-[1.6]">
                      White, mist, and ink are the section backgrounds.
                    </p>
                  </Section>
                </Specimen>

                <Specimen title="Form field">
                  <label className="block text-base leading-[1.6]">
                    <span className={fieldLabelClass(column.onInk ? "onInk" : "onLight")}>Work email</span>
                    <input
                      type="email"
                      readOnly
                      defaultValue="name@example.com"
                      aria-invalid="true"
                      aria-describedby={`brand-check-email-${column.id}`}
                      className={fieldClassName(column.onInk ? "onInk" : "onLight")}
                    />
                    <FieldError
                      id={`brand-check-email-${column.id}`}
                      message="Enter a work email."
                      tone={column.onInk ? "dark" : "light"}
                    />
                  </label>
                </Specimen>

                <Specimen title="Logos">
                  <div className="space-y-6">
                    <div>
                      <p className={`mb-2 text-sm leading-[1.6] ${caption}`}>Header lockup</p>
                      <Logo tone={column.onInk ? "ink" : "light"} />
                    </div>
                    {lockups
                      .filter((lockup) => lockup.on === "both" || lockup.on === (column.onInk ? "ink" : "light"))
                      .map((lockup) => (
                        <figure key={lockup.src}>
                          <Image
                            src={lockup.src}
                            alt={lockup.alt}
                            width={lockup.width}
                            height={lockup.height}
                            unoptimized
                            className={lockup.className}
                          />
                          <figcaption className={`mt-2 text-sm leading-[1.6] ${caption}`}>
                            {lockup.src.replace("/brand/", "")}
                          </figcaption>
                        </figure>
                      ))}
                  </div>
                </Specimen>

                <Specimen title="Graphic element">
                  <GradientAccent />
                  <svg viewBox="0 0 400 48" className="mt-4 h-12 w-full text-green-600" fill="none" aria-hidden="true">
                    <path
                      d="M0 32C40 32 40 8 80 8s40 24 80 24 40-24 80-24 40 24 80 24 40-24 80-24"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  </svg>
                </Specimen>
              </section>
            )
          })}
        </div>
      </div>

      <p className={`${eyebrowClass} site-container pb-6 text-text-muted`}>CTA band</p>
      <CtaBand
        title="Schedule a call"
        text="The closing band: ink background, a short line, and the primary button."
        cta="Schedule a Call"
        ctaHref="/schedule-a-call"
      />
    </main>
  )
}
