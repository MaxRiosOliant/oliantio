import { linkOnLightClass } from "@/components/ui/link"
import { Section } from "@/components/ui/Section"

type FamilyBandProps = {
  text: string
  linkLabel: string
  href: string
}

export function FamilyBand({ text, linkLabel, href }: FamilyBandProps) {
  return (
    <Section tone="mist" padding="compact">
      <p className="text-lg leading-[1.6]">
        {text}{" "}
        <a href={href} rel="noopener" className={linkOnLightClass}>
          {linkLabel}
        </a>
      </p>
    </Section>
  )
}
