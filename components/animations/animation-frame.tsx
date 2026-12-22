import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

// Marco común de las animaciones de los artículos. `not-prose` porque dentro del texto de un post heredarían
// sus márgenes y su estilo de código.
export function AnimationFrame({ title, action, children, className }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <figure className={cn("not-prose my-8 space-y-3 rounded-xl border bg-card p-4 text-card-foreground", className)}>
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm font-semibold">
        {title}
        {action}
      </figcaption>
      {children}
    </figure>
  )
}

// Título y explicación del paso. Van todos en la misma celda y se ve solo el actual: el hueco es siempre el
// del más largo, así que al avanzar no se mueve lo de debajo, y todos los textos están en el HTML.
export function StepNotes({ steps, index }: { steps: { title: string; note: ReactNode }[]; index: number }) {
  return (
    <div className="grid" aria-live="polite">
      {steps.map((step, i) => (
        <div
          key={i}
          aria-hidden={i !== index}
          className={cn("col-start-1 row-start-1 space-y-1 text-sm transition-opacity duration-300 motion-reduce:transition-none", i === index ? "opacity-100" : "invisible opacity-0")}
        >
          <p className="font-medium">{step.title}</p>
          <div className="text-muted-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em]">{step.note}</div>
        </div>
      ))}
    </div>
  )
}
