"use client"

import { useMemo, useRef } from "react"
import katex from "katex"
import "katex/dist/katex.min.css"
import toast from "react-hot-toast"
import { Copy } from "lucide-react"
import { SelectField } from "@/components/tools/fields"
import { ToolActions } from "@/components/tools/copy-link-button"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { applySnippet, SNIPPET_GROUPS } from "@/lib/tools/latex/snippets"

const EXAMPLES = [
  { value: "", label: "Elige un ejemplo…" },
  { value: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", label: "Fórmula de la ecuación de segundo grado" },
  { value: "\\int_{0}^{1} x^2\\,dx = \\frac{1}{3}", label: "Integral definida" },
  { value: "\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}", label: "Serie de Basilea" },
  { value: "A = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}, \\quad \\det A = -2", label: "Matriz y determinante" },
  { value: "\\begin{cases} x + y = 3 \\\\ x - y = 1 \\end{cases}", label: "Sistema de ecuaciones" },
  { value: "f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}}\\, e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}", label: "Densidad de la normal" },
  { value: "\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1", label: "Límite" },
] as const

const MODES = [
  { value: "display", label: "En bloque (centrada)" },
  { value: "inline", label: "En línea (dentro de un texto)" },
] as const

const DEFAULTS = { tex: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", modo: "display" }

// El TeX es del propio usuario y lo pinta KaTeX con `trust: false` (sin `\href`, `\includegraphics`, etc.),
// así que el HTML que devuelve no trae nada ejecutable. Un error de sintaxis se enseña en lugar del resultado.
function render(tex: string, display: boolean): { html: string; error: null } | { html: null; error: string } {
  try {
    const html = katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: "ignore", trust: false, maxExpand: 1000, maxSize: 30 })
    return { html, error: null }
  } catch (error) {
    return { html: null, error: error instanceof Error ? error.message.replace(/^KaTeX parse error: /, "") : "No se pudo interpretar el LaTeX." }
  }
}

export function LatexTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const display = values.modo !== "inline"
  const area = useRef<HTMLTextAreaElement>(null)
  const rendered = useMemo(() => (values.tex.trim() ? render(values.tex, display) : null), [values.tex, display])

  const insert = (snippet: string) => {
    const field = area.current
    const start = field?.selectionStart ?? values.tex.length
    const end = field?.selectionEnd ?? values.tex.length
    const next = applySnippet(values.tex, start, end, snippet)
    setValue("tex", next.text)
    requestAnimationFrame(() => {
      field?.focus()
      field?.setSelectionRange(next.caret, next.caret)
    })
  }

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(`${what} copiado`)
    } catch {
      toast.error("No se pudo copiar")
    }
  }

  const tex = values.tex.trim()
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Ejemplos" value="" onChange={(v) => v && setValue("tex", v)} options={EXAMPLES} />
          <SelectField label="Modo de la fórmula" value={display ? "display" : "inline"} onChange={(v) => setValue("modo", v)} options={MODES} />
          <div className="space-y-2">
            <p className="text-sm font-medium">Copiar</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" disabled={!tex} onClick={() => copy(tex, "LaTeX")} className="cursor-pointer">
                <Copy aria-hidden="true" />
                LaTeX
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={!tex} onClick={() => copy(`$${tex}$`, "LaTeX en línea")} className="cursor-pointer">
                <Copy aria-hidden="true" />
                {"$…$"}
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={!tex} onClick={() => copy(`$$\n${tex}\n$$`, "LaTeX en bloque")} className="cursor-pointer">
                <Copy aria-hidden="true" />
                {"$$…$$"}
              </Button>
            </div>
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      <div className="space-y-3">
        {SNIPPET_GROUPS.map((group) => (
          <fieldset key={group.title} className="rounded-lg border p-2">
            <legend className="px-1 text-xs text-muted-foreground">{group.title}</legend>
            <div className="flex flex-wrap gap-1">
              {group.snippets.map((snippet) => (
                <Button
                  key={snippet.title}
                  type="button"
                  variant="ghost"
                  size="sm"
                  title={snippet.title}
                  aria-label={snippet.title}
                  onClick={() => insert(snippet.insert)}
                  className="h-8 min-w-8 cursor-pointer px-2 font-normal"
                >
                  {snippet.label}
                </Button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="latex-source">Escribe tu LaTeX</Label>
        <Textarea
          id="latex-source"
          ref={area}
          value={values.tex}
          onChange={(event) => setValue("tex", event.target.value)}
          rows={6}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="font-mono"
          aria-invalid={rendered?.error ? true : undefined}
          aria-describedby="latex-status"
        />
      </div>

      <div aria-live="polite" id="latex-status" className="rounded-xl border bg-card p-4">
        <p className="mb-2 text-xs text-muted-foreground">Vista previa</p>
        {rendered?.html != null ? (
          <div className="overflow-x-auto overflow-y-hidden" dangerouslySetInnerHTML={{ __html: rendered.html }} />
        ) : rendered?.error != null ? (
          <p role="alert" className="font-mono text-sm break-words text-destructive">
            {rendered.error}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Escribe algo de LaTeX para verlo aquí.</p>
        )}
      </div>
    </ToolLayout>
  )
}
