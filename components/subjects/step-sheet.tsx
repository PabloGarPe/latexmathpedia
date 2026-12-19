import { ScrollText, Timer, Wrench } from "lucide-react"
import { ResourceSheet } from "@/components/resource-sheet"

export type StepSheetKind = "pdf" | "quiz" | "tool" | "cheatsheet" | "simulation"

const ICON = { tool: Wrench, cheatsheet: ScrollText, simulation: Timer } as const

// La «hojita» de un paso de la ruta: la dibujada de apuntes y tests (`ResourceSheet`) y, para lo que no es una hoja
// (herramienta, chuleta, simulacro), una del mismo tamaño con su icono.
export function StepSheet({ kind, subjectId }: { kind: StepSheetKind; subjectId?: number }) {
  if (kind === "pdf" || kind === "quiz") return <ResourceSheet kind={kind} subjectId={subjectId} size="sm" />
  const Icon = ICON[kind]
  return (
    <span aria-hidden="true" className="grid h-[35px] w-[26px] shrink-0 place-items-center rounded-[3px] border bg-muted text-muted-foreground">
      <Icon className="size-3.5" />
    </span>
  )
}
