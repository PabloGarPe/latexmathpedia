import { Brackets, ChartSpline, Code2, Cpu, Database, ListTree, Orbit, Route, Shapes, SquareFunction, Type, Workflow, Zap, type LucideIcon } from "lucide-react"
import type { ToolCategory } from "@/lib/tools/registry"
import { cn } from "@/lib/utils"

// Icono y color de cada área de herramientas (#527): lo usan el explorador de `/herramientas` y, si se
// quiere, los chips de Inicio o «Más de {área}». Las clases van enteras (no construidas) para que Tailwind
// las detecte; los tonos son los de `lib/subject-theme.ts` (fondo al 14 %, texto en el 700 y el 300 en oscuro).
type AreaStyle = {
  icon: LucideIcon
  // Baldosa del icono.
  tile: string
  // Texto en el color del área (número, grupo, «N herramientas»).
  text: string
  // Marca del resultado coincidente.
  mark: string
  // Borde y fondo suaves del área elegida.
  current: string
}

export const TOOL_AREA_STYLES: Record<ToolCategory, AreaStyle> = {
  estadistica: {
    icon: ChartSpline,
    tile: "bg-violet-500/14 text-violet-700 dark:bg-violet-500/22 dark:text-violet-300",
    text: "text-violet-700 dark:text-violet-300",
    mark: "bg-violet-500/22 dark:bg-violet-500/35",
    current: "border-violet-500/45 bg-violet-500/7 dark:bg-violet-500/12",
  },
  algebra: {
    icon: Brackets,
    tile: "bg-sky-500/14 text-sky-700 dark:bg-sky-500/22 dark:text-sky-300",
    text: "text-sky-700 dark:text-sky-300",
    mark: "bg-sky-500/22 dark:bg-sky-500/35",
    current: "border-sky-500/45 bg-sky-500/7 dark:bg-sky-500/12",
  },
  analisis: {
    icon: Shapes,
    tile: "bg-pink-500/14 text-pink-700 dark:bg-pink-500/22 dark:text-pink-300",
    text: "text-pink-700 dark:text-pink-300",
    mark: "bg-pink-500/22 dark:bg-pink-500/35",
    current: "border-pink-500/45 bg-pink-500/7 dark:bg-pink-500/12",
  },
  "analisis-numerico": {
    icon: SquareFunction,
    tile: "bg-emerald-500/14 text-emerald-700 dark:bg-emerald-500/22 dark:text-emerald-300",
    text: "text-emerald-700 dark:text-emerald-300",
    mark: "bg-emerald-500/22 dark:bg-emerald-500/35",
    current: "border-emerald-500/45 bg-emerald-500/7 dark:bg-emerald-500/12",
  },
  "ecuaciones-diferenciales": {
    icon: Orbit,
    tile: "bg-cyan-500/14 text-cyan-700 dark:bg-cyan-500/22 dark:text-cyan-300",
    text: "text-cyan-700 dark:text-cyan-300",
    mark: "bg-cyan-500/22 dark:bg-cyan-500/35",
    current: "border-cyan-500/45 bg-cyan-500/7 dark:bg-cyan-500/12",
  },
  optimizacion: {
    icon: Route,
    tile: "bg-amber-500/14 text-amber-700 dark:bg-amber-500/22 dark:text-amber-300",
    text: "text-amber-700 dark:text-amber-300",
    mark: "bg-amber-500/22 dark:bg-amber-500/35",
    current: "border-amber-500/45 bg-amber-500/7 dark:bg-amber-500/12",
  },
  algoritmia: {
    icon: ListTree,
    tile: "bg-rose-500/14 text-rose-700 dark:bg-rose-500/22 dark:text-rose-300",
    text: "text-rose-700 dark:text-rose-300",
    mark: "bg-rose-500/22 dark:bg-rose-500/35",
    current: "border-rose-500/45 bg-rose-500/7 dark:bg-rose-500/12",
  },
  arquitectura: {
    icon: Cpu,
    tile: "bg-orange-500/14 text-orange-700 dark:bg-orange-500/22 dark:text-orange-300",
    text: "text-orange-700 dark:text-orange-300",
    mark: "bg-orange-500/22 dark:bg-orange-500/35",
    current: "border-orange-500/45 bg-orange-500/7 dark:bg-orange-500/12",
  },
  electronica: {
    icon: Zap,
    tile: "bg-yellow-500/14 text-yellow-700 dark:bg-yellow-500/22 dark:text-yellow-300",
    text: "text-yellow-700 dark:text-yellow-300",
    mark: "bg-yellow-500/22 dark:bg-yellow-500/35",
    current: "border-yellow-500/45 bg-yellow-500/7 dark:bg-yellow-500/12",
  },
  sistemas: {
    icon: Database,
    tile: "bg-teal-500/14 text-teal-700 dark:bg-teal-500/22 dark:text-teal-300",
    text: "text-teal-700 dark:text-teal-300",
    mark: "bg-teal-500/22 dark:bg-teal-500/35",
    current: "border-teal-500/45 bg-teal-500/7 dark:bg-teal-500/12",
  },
  informatica: {
    icon: Workflow,
    tile: "bg-indigo-500/14 text-indigo-700 dark:bg-indigo-500/22 dark:text-indigo-300",
    text: "text-indigo-700 dark:text-indigo-300",
    mark: "bg-indigo-500/22 dark:bg-indigo-500/35",
    current: "border-indigo-500/45 bg-indigo-500/7 dark:bg-indigo-500/12",
  },
  programacion: {
    icon: Code2,
    tile: "bg-fuchsia-500/14 text-fuchsia-700 dark:bg-fuchsia-500/22 dark:text-fuchsia-300",
    text: "text-fuchsia-700 dark:text-fuchsia-300",
    mark: "bg-fuchsia-500/22 dark:bg-fuchsia-500/35",
    current: "border-fuchsia-500/45 bg-fuchsia-500/7 dark:bg-fuchsia-500/12",
  },
  utilidades: {
    icon: Type,
    tile: "bg-zinc-500/14 text-zinc-700 dark:bg-zinc-500/22 dark:text-zinc-300",
    text: "text-zinc-700 dark:text-zinc-300",
    mark: "bg-zinc-500/22 dark:bg-zinc-500/35",
    current: "border-zinc-500/45 bg-zinc-500/7 dark:bg-zinc-500/12",
  },
}

// Baldosa con el icono del área. `size` en píxeles (34 en el menú, 52 en la cabecera del área, 24 en los resultados).
export function ToolAreaTile({ category, size, className }: { category: ToolCategory; size: number; className?: string }) {
  const { icon: Icon, tile } = TOOL_AREA_STYLES[category]
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn("grid shrink-0 place-items-center", size >= 48 ? "rounded-[14px]" : size >= 30 ? "rounded-[9px]" : "rounded-md", tile, className)}
    >
      <Icon style={{ width: Math.round(size * 0.5), height: Math.round(size * 0.5) }} strokeWidth={2} />
    </span>
  )
}
