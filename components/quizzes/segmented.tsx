"use client"

import type { ProgressFilter } from "@/lib/quiz-catalog"
import { cn } from "@/lib/utils"

export const PROGRESS_OPTIONS: { value: ProgressFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "todo", label: "Pendientes" },
  { value: "done", label: "Hechos" },
]

// Control segmentado de una sola elección (Todos / Pendientes / Hechos, «Por asignatura» / «Recientes»).
export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
  className?: string
}) {
  return (
    <span role="group" aria-label={label} className={cn("inline-flex gap-0.5 rounded-[9px] bg-muted p-[3px]", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-[26px] cursor-pointer rounded-[7px] px-2.5 text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === option.value ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </span>
  )
}
