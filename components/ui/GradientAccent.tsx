export function GradientAccent({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`h-1 bg-brand-gradient ${className}`} />
}
