import Link from "next/link"

import { OliantAiAccessForm } from "@/components/forms/OliantAiAccessForm"
import { Breadcrumbs, type BreadcrumbItem } from "@/components/sections/Breadcrumbs"
import { CtaBand } from "@/components/sections/CtaBand"
import { HeroCurve } from "@/components/sections/HeroCurve"
import { Eyebrow } from "@/components/ui/Eyebrow"
import { linkOnLightClass } from "@/components/ui/link"
import { Section } from "@/components/ui/Section"
import { TextCard } from "@/components/ui/TextCard"
import { solutions } from "@/lib/content"
import type { CaseStudyIndexMeta, CaseStudyMeta, SolutionMeta } from "@/lib/content/records"
import { buildMetadata } from "@/lib/seo"

const sectionTitleClass =
  "trim-text text-[clamp(2rem,1.857143rem+0.714286vw,2.5rem)] leading-none font-bold tracking-[-0.03em] text-balance"

type Narrative = Pick<
  SolutionMeta,
  "title" | "path" | "eyebrow" | "h1" | "intro" | "sections" | "cta" | "related"
>

type SectionData = Narrative["sections"][number]
type Tone = "white" | "mist"

export function narrativeMetadata(page: {
  title: string
  metaTitle: string
  metaDescription: string
  path: string
}) {
  return buildMetadata({
    title: page.title,
    absoluteTitle: page.metaTitle,
    description: page.metaDescription,
    path: page.path,
  })
}

function crumbsFor(page: { title: string; path: string }): BreadcrumbItem[] {
  if (page.path.startsWith("/case-studies/")) {
    return [
      { label: "Home", href: "/" },
      { label: "Case studies", href: "/case-studies" },
      { label: page.title },
    ]
  }
  if (page.path.startsWith("/solutions/")) {
    return [
      { label: "Home", href: "/" },
      { label: "Solutions" },
      { label: page.title },
    ]
  }
  if (page.path.startsWith("/services/")) {
    return [
      { label: "Home", href: "/" },
      { label: "Services" },
      { label: page.title },
    ]
  }
  return [
    { label: "Home", href: "/" },
    { label: page.title },
  ]
}

function NarrativeHero({
  eyebrow,
  title,
  intro,
  path,
  crumbs,
}: {
  eyebrow: string
  title: string
  intro: string
  path: string
  crumbs: readonly BreadcrumbItem[]
}) {
  return (
    <section className="relative -mt-[5.125rem] overflow-hidden bg-ink pt-[5.125rem] pb-[calc(var(--size-10rem)+1.5rem)] text-white">
      <div className="site-container relative">
        <Breadcrumbs tone="ink" className="pt-6" path={path} items={crumbs} />
        <div className="flex max-w-[43rem] flex-col items-start">
          <Eyebrow tone="ink" className="mt-8">
            {eyebrow}
          </Eyebrow>
          <h1 className="trim-display mt-6 font-display text-[length:var(--size-3-5rem)] leading-none font-black text-balance text-white">
            {title}
          </h1>
          <p className="trim-text mt-6 text-lg leading-[1.6]">{intro}</p>
        </div>
      </div>
      <HeroCurve />
    </section>
  )
}

function BoxLink({ href, label }: { href: string; label: string }) {
  const className = `mt-4 inline-block ${linkOnLightClass}`
  if (href.startsWith("http")) {
    return (
      <a href={href} className={className} rel="noopener">
        {label}
      </a>
    )
  }
  return (
    <Link href={href} className={className}>
      {label}
    </Link>
  )
}

function SectionBody({ section, tone }: { section: SectionData; tone: Tone }) {
  const boxSurface = tone === "white" ? "bg-mist" : "bg-white"
  return (
    <>
      <h2 className={sectionTitleClass}>{section.heading}</h2>
      {section.intro ? (
        <p className="mt-4 max-w-[65ch] text-lg leading-[1.6]">{section.intro}</p>
      ) : null}
      {section.style === "bullets" && section.items.length > 0 ? (
        <ul className="mt-6 flex max-w-[65ch] list-disc flex-col gap-3 ps-6">
          {section.items.map((item) => (
            <li key={item.text} className="text-base leading-[1.6]">
              {item.title ? <span className="font-bold">{item.title}. </span> : null}
              {item.text}
            </li>
          ))}
        </ul>
      ) : null}
      {section.style === "steps" ? (
        <ol className="mt-6 flex max-w-[65ch] list-decimal flex-col gap-8 ps-6">
          {section.items.map((item) => (
            <li key={item.title ?? item.text} className="text-base leading-[1.6]">
              {item.title ? (
                <h3 className="text-xl leading-[1.1] font-bold text-balance">{item.title}</h3>
              ) : null}
              <p className={item.title ? "mt-2" : undefined}>{item.text}</p>
            </li>
          ))}
        </ol>
      ) : null}
      {section.style === "cards" ? (
        <div className="mt-8 grid gap-6 min-[62rem]:grid-cols-2">
          {section.items.map((item) => (
            <TextCard key={item.title ?? item.text} title={item.title ?? item.text}>
              {item.title ? item.text : null}
            </TextCard>
          ))}
        </div>
      ) : null}
      {section.style === "prose" ? (
        <div className="mt-6 flex max-w-[65ch] flex-col gap-4">
          {section.items.map((item) => (
            <div key={item.text}>
              {item.title ? (
                <h3 className="mb-2 text-xl leading-[1.1] font-bold text-balance">{item.title}</h3>
              ) : null}
              <p className="text-base leading-[1.6]">{item.text}</p>
            </div>
          ))}
        </div>
      ) : null}
      {section.box ? (
        <aside className={`mt-8 max-w-[65ch] rounded-main border border-border p-6 ${boxSurface}`}>
          <h3 className="text-xl leading-[1.1] font-bold text-balance">{section.box.title}</h3>
          <p className="mt-3 text-base leading-[1.6]">{section.box.text}</p>
          {section.box.note ? (
            <p className="mt-3 text-base leading-[1.6]">{section.box.note}</p>
          ) : null}
          {section.box.signup === "oliant-ai-access" ? (
            <OliantAiAccessForm />
          ) : section.box.href && section.box.linkLabel ? (
            <BoxLink href={section.box.href} label={section.box.linkLabel} />
          ) : null}
        </aside>
      ) : null}
    </>
  )
}

function NarrativeClose({
  related,
  cta,
  tone,
}: {
  related: Narrative["related"]
  cta: Narrative["cta"]
  tone: Tone
}) {
  return (
    <>
      <Section tone={tone}>
        <h2 className={sectionTitleClass}>Related</h2>
        <div className="mt-8 grid gap-6 min-[62rem]:grid-cols-2">
          {related.map((link) => (
            <TextCard
              key={link.href}
              title={link.title}
              href={link.href}
              linkLabel={`See ${link.title}`}
            >
              {solutions.find((item) => item.path === link.href)?.intro}
            </TextCard>
          ))}
        </div>
      </Section>
      <CtaBand title={cta.title} text={cta.text} cta={cta.label} ctaHref={cta.href} />
    </>
  )
}

export function NarrativePage({ page }: { page: Narrative }) {
  return (
    <>
      <NarrativeHero
        eyebrow={page.eyebrow}
        title={page.h1}
        intro={page.intro}
        path={page.path}
        crumbs={crumbsFor(page)}
      />
      {page.sections.map((section, index) => {
        const tone: Tone = index % 2 === 0 ? "white" : "mist"
        return (
          <Section key={section.heading} tone={tone}>
            <SectionBody section={section} tone={tone} />
          </Section>
        )
      })}
      <NarrativeClose
        related={page.related}
        cta={page.cta}
        tone={page.sections.length % 2 === 0 ? "white" : "mist"}
      />
    </>
  )
}

export function CaseStudyIndex({
  page,
  studies,
}: {
  page: CaseStudyIndexMeta
  studies: readonly CaseStudyMeta[]
}) {
  const ordered = [...studies].sort(
    (a, b) => a.order - b.order || a.slug.localeCompare(b.slug),
  )
  return (
    <>
      <NarrativeHero
        eyebrow={page.eyebrow}
        title={page.h1}
        intro={page.intro}
        path={page.path}
        crumbs={[
          { label: "Home", href: "/" },
          { label: page.title },
        ]}
      />
      {ordered.map((study, index) => (
        <Section key={study.slug} tone={index % 2 === 0 ? "white" : "mist"}>
          <h2 className={sectionTitleClass}>{study.h1}</h2>
          <p className="mt-4 max-w-[65ch] text-lg leading-[1.6]">{study.summary}</p>
          <Link href={study.path} className={`mt-4 inline-block ${linkOnLightClass}`}>
            Read the case study
            <span className="sr-only">: {study.title}</span>
          </Link>
        </Section>
      ))}
      <NarrativeClose
        related={page.related}
        cta={page.cta}
        tone={ordered.length % 2 === 0 ? "white" : "mist"}
      />
    </>
  )
}
