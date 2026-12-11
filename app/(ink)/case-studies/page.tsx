import { CaseStudyIndex, narrativeMetadata } from "@/components/sections/NarrativePage"
import { caseStudies, caseStudyIndex } from "@/lib/content"

export const metadata = narrativeMetadata(caseStudyIndex)

export default function CaseStudiesPage() {
  return <CaseStudyIndex page={caseStudyIndex} studies={caseStudies} />
}
