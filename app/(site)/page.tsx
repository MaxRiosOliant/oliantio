import {
  HomeClose,
  HomeDelivery,
  HomeFamily,
  HomeHero,
  HomeProblem,
  HomeProof,
  HomeSolutions,
  HomeSteps,
} from "@/components/sections/HomePage"
import { Insights } from "@/components/sections/Insights"
import { homepage, publishedArticles } from "@/lib/content"
import { buildMetadata, organizationJsonLd } from "@/lib/seo"

const newestArticles = [...publishedArticles]
  .sort((a, b) => {
    if (a.date === b.date) {
      return a.slug < b.slug ? -1 : 1
    }

    return a.date < b.date ? 1 : -1
  })
  .slice(0, 3)

export const metadata = buildMetadata({
  title: "Home",
  absoluteTitle: homepage.metaTitle,
  description: homepage.metaDescription,
  path: "/",
})

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd()).replace(/</g, "\\u003c"),
        }}
      />
      <HomeHero hero={homepage.hero} />
      <HomeProblem problem={homepage.problem} />
      <HomeSolutions solutions={homepage.solutions} />
      <HomeSteps steps={homepage.steps} />
      <HomeProof proof={homepage.proof} />
      <HomeDelivery delivery={homepage.delivery} />
      <HomeFamily family={homepage.family} />
      <Insights articles={newestArticles} />
      <HomeClose cta={homepage.cta} />
    </>
  )
}
