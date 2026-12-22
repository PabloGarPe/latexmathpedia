"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

// Bloque de código (LaTeX) con botón de copiar.
export function CodeOutput({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{label}</h3>
        <Button type="button" size="sm" variant="outline" onClick={copy} aria-live="polite">
          {copied ? "Copiado" : "Copiar"}
        </Button>
      </div>
      <pre className="bg-muted overflow-x-auto rounded-lg border p-3 text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}
