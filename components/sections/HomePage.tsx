import Image from "next/image"
import Link from "next/link"

import { NewsletterForm } from "@/components/layout/NewsletterForm"
import { ButtonLink } from "@/components/ui/ButtonLink"
import { Eyebrow } from "@/components/ui/Eyebrow"
import { linkOnInkClass, linkOnLightClass } from "@/components/ui/link"
import { Section } from "@/components/ui/Section"
import { TextCard } from "@/components/ui/TextCard"
import type { HomepageMeta } from "@/lib/content/records"

const sectionTitleClass =
  "trim-text text-[clamp(2rem,1.857143rem+0.714286vw,2.5rem)] leading-none font-bold tracking-[-0.03em] text-balance"

export function HomeHero({ hero }: { hero: HomepageMeta["hero"] }) {
  return (
    <section className="relative -mt-[5.125rem] bg-ink pt-[5.125rem] pb-[var(--size-10rem)] text-white">
      <div className="site-container">
        <div className="grid items-center gap-12 desk:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="flex max-w-[43rem] flex-col items-start">
            <Eyebrow tone="ink" className="mt-8">
              {hero.eyebrow}
            </Eyebrow>
            <h1 className="trim-display mt-6 font-display text-[length:var(--size-3-5rem)] leading-none font-black text-balance text-white">
              {hero.h1}
            </h1>
            <p className="trim-text mt-6 text-lg leading-[1.6]">{hero.intro}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ButtonLink href={hero.primaryCta.href}>{hero.primaryCta.label}</ButtonLink>
              <ButtonLink href={hero.secondaryCta.href} variant="secondary">
                {hero.secondaryCta.label}
              </ButtonLink>
            </div>
          </div>
          <div aria-hidden="true" className="mx-auto size-40 shrink-0 overflow-hidden desk:size-60">
            <Image
              src="/brand/oliant-isotype.svg"
              alt=""
              width={608}
              height={608}
              unoptimized
              className="h-full w-full"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export function HomeProblem({ problem }: { problem: HomepageMeta["problem"] }) {
  return (
    <Section tone="white">
      <h2 className={sectionTitleClass}>{problem.heading}</h2>
      <p className="mt-4 max-w-[65ch] text-lg leading-[1.6]">{problem.text}</p>
    </Section>
  )
}

export function HomeSolutions({ solutions }: { solutions: HomepageMeta["solutions"] }) {
  return (
    <Section tone="mist">
      <h2 className={sectionTitleClass}>{solutions.heading}</h2>
      <div className="mt-8 grid gap-6 min-[62rem]:grid-cols-2">
        {solutions.items.map((item) => (
          <TextCard key={item.href} title={item.title} href={item.href} linkLabel={item.linkLabel}>
            {item.text}
          </TextCard>
        ))}
      </div>
    </Section>
  )
}

export function HomeSteps({ steps }: { steps: HomepageMeta["steps"] }) {
  return (
    <Section tone="white">
      <h2 className={sectionTitleClass}>{steps.heading}</h2>
      <ol className="mt-6 flex max-w-[65ch] list-decimal flex-col gap-8 ps-6">
        {steps.items.map((item) => (
          <li key={item.title} className="text-base leading-[1.6]">
            <h3 className="text-xl leading-[1.1] font-bold text-balance">{item.title}</h3>
            <p className="mt-2">{item.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  )
}

export function HomeProof({ proof }: { proof: HomepageMeta["proof"] }) {
  return (
    <Section tone="mist">
      <h2 className={sectionTitleClass}>{proof.heading}</h2>
      <div className="mt-8 grid gap-6 min-[62rem]:grid-cols-2">
        {proof.items.map((item) => (
          <TextCard key={item.href} title={item.title} href={item.href} linkLabel={item.linkLabel}>
            {item.text}
          </TextCard>
        ))}
      </div>
      <p className="mt-8 max-w-[65ch] text-base leading-[1.6]">{proof.partner}</p>
    </Section>
  )
}

export function HomeDelivery({ delivery }: { delivery: HomepageMeta["delivery"] }) {
  return (
    <Section tone="white">
      <h2 className={sectionTitleClass}>{delivery.heading}</h2>
      <div className="mt-8 grid gap-6 min-[62rem]:grid-cols-2">
        {delivery.items.map((item) => (
          <TextCard key={item.title} title={item.title}>
            {item.text}
          </TextCard>
        ))}
      </div>
      <Link href={delivery.href} className={`mt-8 inline-block ${linkOnLightClass}`}>
        {delivery.linkLabel}
      </Link>
    </Section>
  )
}

export function HomeFamily({ family }: { family: HomepageMeta["family"] }) {
  return (
    <Section tone="ink">
      <h2 className={`${sectionTitleClass} max-w-[24ch]`}>{family.heading}</h2>
      <p className="mt-4 max-w-[65ch] text-lg leading-[1.6]">{family.text}</p>
      <a href={family.href} rel="noopener" className={`mt-6 inline-block ${linkOnInkClass}`}>
        {family.linkLabel}
      </a>
    </Section>
  )
}

export function HomeClose({ cta }: { cta: HomepageMeta["cta"] }) {
  return (
    <Section tone="ink">
      <div className="grid items-start gap-10 min-[62rem]:grid-cols-2">
        <div>
          <h2 className={sectionTitleClass}>{cta.title}</h2>
          <p className="mt-4 max-w-[60ch] text-lg leading-[1.6]">{cta.text}</p>
          <ButtonLink href={cta.href} className="mt-8">
            {cta.label}
          </ButtonLink>
        </div>
        <div className="rounded-main bg-mist px-8 text-ink min-[62rem]:px-10">
          <NewsletterForm idPrefix="homepage-newsletter" />
        </div>
      </div>
    </Section>
  )
}
