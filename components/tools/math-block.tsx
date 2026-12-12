"use client"

import { useMemo } from "react"
import katex from "katex"
import "katex/dist/katex.min.css"
import { cn } from "@/lib/utils"

// Fórmula en LaTeX con KaTeX. Solo recibe TeX que arma la propia herramienta con números ya
// formateados (nunca texto libre del usuario), y `throwOnError: false` deja una fórmula rota como texto.
export function MathBlock({ tex, display = true, className }: { tex: string; display?: boolean; className?: string }) {
  const html = useMemo(() => katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: false, trust: false }), [tex, display])
  return (
    <span
      className={cn(display ? "block overflow-x-auto overflow-y-hidden py-1" : "inline", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
