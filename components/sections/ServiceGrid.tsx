import Image from "next/image"
import Link from "next/link"

import { focusRingLight } from "@/components/ui/focus"
import { home } from "@/content/home"

const services = home.services

export function ServiceGrid() {
  return (
    <section className="bg-white py-section text-ink">
      <div className="site-container">
        <h2 className="trim-text mb-8 text-[clamp(2rem,1.857143rem+0.714286vw,2.5rem)] leading-none font-bold tracking-[-0.03em]">
          {services.title[0]}
          <br />
          {services.title[1]}
        </h2>
        <div className="grid gap-6 desk:grid-cols-2 desk:gap-16">
          {services.items.map((item) => (
            <article key={item.title} className="group relative rounded-main border border-border bg-white">
              <div className="flex h-full flex-col gap-6 rounded-main bg-white px-8 py-12 transition-colors duration-500 group-hover:bg-mist desk:px-16 desk:py-[5.5rem]">
                <Image src={item.icon} alt="" width={48} height={48} unoptimized className="size-12" />
                <h3 className="trim-text text-[clamp(1.75rem,1.678571rem+0.357143vw,2rem)] leading-[1.1] font-bold tracking-[-0.03em] text-ink underline decoration-green-600 decoration-2 underline-offset-4">
                  {item.title}
                </h3>
                <p className="trim-text max-w-lg text-base leading-[1.6]">{item.text}</p>
              </div>
              <Link
                href={item.href}
                aria-label={item.title}
                className={`absolute inset-0 rounded-main ${focusRingLight}`}
              />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
