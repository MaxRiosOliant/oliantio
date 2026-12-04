import type { ReactNode } from "react"
import Image from "next/image"

type ServiceCatalogItem = {
  title: string
  id?: string
  icon: string
  paragraphs: ReactNode[]
  list?: string[]
}

type ServiceCatalogProps = {
  id?: string
  title: string
  intro: string
  items: ServiceCatalogItem[]
}

export function ServiceCatalog({ id, title, intro, items }: ServiceCatalogProps) {
  return (
    <section
      id={id}
      className={`bg-white py-section text-ink${id ? " scroll-mt-[5.125rem]" : ""}`}
    >
      <div className="site-container">
        <h2 className="trim-text mb-6 text-[clamp(2rem,1.857143rem+0.714286vw,2.5rem)] leading-none font-bold tracking-[-0.03em] text-balance">
          {title}
        </h2>
        <p className="trim-text max-w-[60ch] text-base leading-[1.6]">{intro}</p>
        <ul className="mt-[clamp(2.5rem,2.071429rem+2.142857vw,4rem)] grid list-none gap-[clamp(1.75rem,1.678571rem+0.357143vw,2rem)] [grid-template-columns:repeat(auto-fit,minmax(min(100%,30rem),1fr))]">
          {items.map((item) => (
            <li
              key={item.title}
              id={item.id}
              className={`flex items-start gap-6${item.id ? " scroll-mt-[5.125rem]" : ""}`}
            >
              <Image
                src={item.icon}
                alt=""
                width={32}
                height={32}
                unoptimized
                className="size-8 shrink-0"
              />
              <div>
                <h3 className="trim-text mb-6 text-xl leading-[1.1] font-bold text-balance">
                  {item.title}
                </h3>
                {item.paragraphs.map((paragraph, index) => (
                  <p key={index} className="mb-3 text-base leading-[1.6] [&_a]:text-link-on-light [&_a]:underline [&_a]:decoration-green-600 [&_a]:decoration-2 [&_a]:underline-offset-4 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-focus">
                    {paragraph}
                  </p>
                ))}
                {item.list ? (
                  <ul className="list-inside list-disc text-base leading-[1.6]">
                    {item.list.map((entry) => (
                      <li key={entry} className="pl-4">
                        {entry}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
