"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

// Piezas de las animaciones de Bases de Datos: filas de tabla y consultas en SQL.

export const TONE = {
  idle: "border-border bg-background",
  exact: "border-blue-500/60 bg-blue-500/15",
  moving: "border-orange-500 bg-orange-500/20",
  ok: "border-emerald-500 bg-emerald-500/20",
  bad: "border-red-500/60 bg-red-500/10 text-muted-foreground line-through",
  off: "border-border bg-background opacity-40",
}
export type Tone = keyof typeof TONE

// Una fila (o media, en el resultado de un JOIN). `null` se pinta como NULL.
export function Row({ cells, tone = "idle", className, highlight }: { cells: (string | number | null)[]; tone?: Tone; className?: string; highlight?: number }) {
  return (
    <div className={cn("grid h-7 auto-cols-fr grid-flow-col items-center rounded border text-center text-xs tabular-nums transition-colors duration-300 motion-reduce:transition-none sm:text-sm", TONE[tone], className)}>
      {cells.map((cell, i) => (
        <span key={i} className={cn("truncate px-1", cell === null && "font-mono text-xs italic text-red-700 no-underline dark:text-red-400", i === highlight && "font-bold")}>{cell ?? "NULL"}</span>
      ))}
    </div>
  )
}

export function Head({ columns, className }: { columns: string[]; className?: string }) {
  return (
    <div className={cn("grid auto-cols-fr grid-flow-col text-center text-xs text-muted-foreground", className)}>
      {columns.map((column, i) => <span key={i} className="truncate px-1">{column}</span>)}
    </div>
  )
}

const WORDS = /\b(SELECT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|INNER|LEFT|RIGHT|FULL|CROSS|JOIN|ON|AND|AS|NOT|EXISTS|COUNT|SUM|AVG|MAX|NULL)\b/

// Una línea de SQL con las palabras clave resaltadas; la sangría se conserva.
export function SqlText({ children }: { children: string }) {
  return (
    <span className="whitespace-pre-wrap">
      {children.split(WORDS).map((part, i) => (i % 2 ? <span key={i} className="font-semibold text-blue-700 dark:text-blue-400">{part}</span> : part))}
    </span>
  )
}

export function Sql({ lines, className }: { lines: string[]; className?: string }) {
  return (
    <div className={cn("rounded-lg border bg-muted/40 px-3 py-2 font-mono text-xs leading-6 sm:text-[0.8rem]", className)}>
      {lines.map((line, i) => <div key={i}><SqlText>{line}</SqlText></div>)}
    </div>
  )
}

export const Caption = ({ children }: { children: ReactNode }) => <div className="text-xs font-medium">{children}</div>
