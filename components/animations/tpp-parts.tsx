"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

// Piezas de las animaciones de Paradigmas: código en C# con la línea que se ejecuta marcada y la «mochila» de una clausura.

const WORDS = /(\/\/.*$|"[^"]*"|\b(?:int|void|var|new|return|yield|break|while|true|if|for|foreach|in|await|async|null|instanceof|try|catch|finally|throw|let|const|function)\b)/

export function CSharp({ children }: { children: string }) {
  return (
    <>
      {children.split(WORDS).map((part, i) => (i % 2 ? <span key={i} className={part.startsWith("//") ? "text-muted-foreground" : part.startsWith('"') ? "text-emerald-700 dark:text-emerald-400" : "font-semibold text-blue-700 dark:text-blue-400"}>{part}</span> : part))}
    </>
  )
}

// `active`: líneas que se están ejecutando. `paused`: donde se quedó esperando. Una línea `null` reserva su hueco.
export function Code({ lines, active = [], paused = null, dim, className }: { lines: (string | null)[]; active?: number[]; paused?: number | null; dim?: boolean; className?: string }) {
  return (
    <div className={cn("rounded-lg border bg-muted/40 px-1.5 py-2 font-mono text-[11px] leading-5 transition-opacity duration-300 motion-reduce:transition-none sm:text-xs sm:leading-6", dim && "opacity-60", className)}>
      {lines.map((line, i) => (
        <div key={i} className={cn("rounded border border-transparent px-1.5 whitespace-pre-wrap transition-colors duration-300 motion-reduce:transition-none", active.includes(i) && "bg-orange-500/25", paused === i && "border-dashed border-orange-500")}>
          {line === null ? "\u00a0" : <CSharp>{line}</CSharp>}
        </div>
      ))}
    </div>
  )
}

// Código al lado del dibujo solo si caben los dos sin partir las líneas; mira el ancho del artículo, no el de la ventana.
export const Columns = ({ children }: { children: ReactNode }) => (
  <div className="@container">
    <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">{children}</div>
  </div>
)

export const Label = ({ children }: { children: ReactNode }) => <div className="text-xs font-medium">{children}</div>

// Una función y, debajo, la caja con la variable que se lleva. Con `shared`, la caja es una sola para todas.
export function Backpacks({ names, body, boxes, shared, lit = null, results }: { names: (string | null)[]; body: string; boxes: (string | null)[]; shared: boolean; lit?: number | null; results?: ReactNode[] }) {
  const cell = "rounded-lg border-2 px-1 text-center transition-colors duration-300 motion-reduce:transition-none"
  return (
    <div className="grid grid-cols-3 gap-x-2 text-xs sm:text-sm">
      {names.map((name, i) => (
        <div key={i} className={cn(cell, "py-2", name === null ? "border-dashed opacity-40" : lit === i ? "border-orange-500 bg-orange-500/15" : "border-border bg-background")}>
          <div className="truncate font-mono text-[11px] font-semibold sm:text-xs">{name ?? "…"}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{body}</div>
          {results && <div className="h-5 truncate font-semibold tabular-nums">{results[i]}</div>}
        </div>
      ))}
      {names.map((name, i) => <div key={`t${i}`} className={cn("mx-auto h-4 w-0.5", name === null ? "bg-transparent" : "bg-blue-500")} />)}
      {(shared ? [boxes[0]] : boxes).map((box, i) => (
        <div key={`c${i}`} className={cn(cell, "px-0 py-1.5 font-mono text-[11px] whitespace-nowrap tabular-nums sm:text-xs", shared && "col-span-3", box === null ? "border-dashed opacity-40" : "border-blue-500 bg-blue-500/15 font-semibold")}>{box ?? "…"}</div>
      ))}
    </div>
  )
}
