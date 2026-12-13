"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import katex from "katex"
import "katex/dist/katex.min.css"
import toast from "react-hot-toast"
import { Copy, Download, ImageIcon } from "lucide-react"
import { SelectField } from "@/components/tools/fields"
import { ToolActions } from "@/components/tools/copy-link-button"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { RichText } from "@/components/rich-text/rich-text"
import { download, toMathML, toPngBlob, toSvgText, type Background } from "@/lib/tools/latex/export"
import { applySnippet, findSnippet, SHORTCUTS, shortcutOf, SNIPPET_GROUPS } from "@/lib/tools/latex/snippets"

const EXAMPLES = [
  { value: "", label: "Elige un ejemplo…" },
  { value: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", label: "Fórmula de la ecuación de segundo grado" },
  { value: "\\int_{0}^{1} x^2\\,dx = \\frac{1}{3}", label: "Integral definida" },
  { value: "\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}", label: "Serie de Basilea" },
  { value: "A = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}, \\quad \\det A = -2", label: "Matriz y determinante" },
  { value: "\\begin{cases} x + y = 3 \\\\ x - y = 1 \\end{cases}", label: "Sistema de ecuaciones" },
  { value: "f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}}\\, e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}", label: "Densidad de la normal" },
  { value: "\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1", label: "Límite" },
  { value: "Si $a>0$, entonces $\\int_0^a x\\,dx=\\frac{a^2}{2}$.\n\nEn bloque:\n\n$$e^{i\\pi}+1=0$$", label: "Texto con fórmulas (modo texto)" },
] as const

const MODES = [
  { value: "display", label: "En bloque (centrada)" },
  { value: "inline", label: "En línea (dentro de un texto)" },
  { value: "texto", label: "Texto con $…$ (Markdown)" },
] as const

const BACKGROUNDS = [
  { value: "transparent", label: "Transparente" },
  { value: "white", label: "Blanco" },
] as const

// Nombres cortos de las pestañas de la paleta.
const TAB_LABEL: Record<string, string> = { "Matrices y sistemas": "Matrices", "Letras griegas": "Griegas" }

const DRAFT_KEY = "mathtexpedia:latex-draft"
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
  const text = values.modo === "texto"
  const display = values.modo !== "inline"
  const area = useRef<HTMLTextAreaElement>(null)
  const rendered = useMemo(() => (values.tex.trim() && !text ? render(values.tex, display) : null), [values.tex, display, text])
  const [background, setBackground] = useState<Background>("transparent")
  const [busy, setBusy] = useState(false)
  const [restored, setRestored] = useState(false)
  const [ready, setReady] = useState(false)

  // Borrador: se guarda en este navegador (`localStorage`) y se recupera al volver si el enlace no trae una
  // fórmula. Se lee tras montar (no al renderizar) para que el HTML del servidor y el del cliente coincidan.
  useEffect(() => {
    if (typeof initial.tex !== "string") {
      try {
        const draft = window.localStorage.getItem(DRAFT_KEY)
        if (draft && draft !== DEFAULTS.tex) {
          setValue("tex", draft.slice(0, 4000))
          setRestored(true)
        }
      } catch {
        // Sin almacenamiento (modo privado, bloqueado): el editor funciona igual, sin borrador.
      }
    }
    setReady(true)
    // Solo al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (!ready) return
    const timer = window.setTimeout(() => {
      try {
        if (values.tex.trim()) window.localStorage.setItem(DRAFT_KEY, values.tex)
        else window.localStorage.removeItem(DRAFT_KEY)
      } catch {
        // Ver arriba.
      }
    }, 400)
    return () => window.clearTimeout(timer)
  }, [values.tex, ready])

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

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && values.tex.trim()) {
      event.preventDefault()
      void copy(values.tex.trim(), "LaTeX")
      return
    }
    if (!event.altKey || event.ctrlKey || event.metaKey) return
    const shortcut = SHORTCUTS[event.code]
    const snippet = shortcut && findSnippet(shortcut.title)
    if (snippet) {
      event.preventDefault()
      insert(snippet.insert)
    }
  }

  const tex = values.tex.trim()
  const exportable = Boolean(tex) && !text && !rendered?.error

  // `run` falla con un mensaje legible; mientras tanto los botones de exportar quedan desactivados.
  const exportAs = async (what: string, run: () => Promise<void>) => {
    setBusy(true)
    try {
      await run()
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : `No se pudo exportar ${what}`)
    } finally {
      setBusy(false)
    }
  }
  const copyMathML = () => exportAs("MathML", async () => {
    const mathml = toMathML(tex, display)
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([mathml], { type: "text/plain" }), "text/html": new Blob([mathml], { type: "text/html" }) })])
    } else await navigator.clipboard.writeText(mathml)
    toast.success("MathML copiado: pégalo en Word")
  })
  const copyPng = () => exportAs("la imagen", async () => {
    const blob = await toPngBlob(tex, display, background)
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
    toast.success("Imagen copiada")
  })
  const downloadPng = () => exportAs("la imagen", async () => {
    download(await toPngBlob(tex, display, background), "formula.png")
  })
  const downloadSvg = () => exportAs("el SVG", async () => {
    download(new Blob([await toSvgText(tex, display, background)], { type: "image/svg+xml" }), "formula.svg")
  })
  const copySvg = () => exportAs("el SVG", async () => {
    await navigator.clipboard.writeText(await toSvgText(tex, display, background))
    toast.success("SVG copiado")
  })

  return (
    <ToolLayout
      resultsFirst
      inputs={
        <>
          <SelectField
            label="Ejemplos"
            value=""
            onChange={(v) => {
              if (!v) return
              setValue("tex", v)
              if (v.includes("$")) setValue("modo", "texto")
              else if (text) setValue("modo", "display")
            }}
            options={EXAMPLES}
          />
          <SelectField label="Modo" value={text ? "texto" : display ? "display" : "inline"} onChange={(v) => setValue("modo", v)} options={MODES} />
          <div className="space-y-2">
            <p className="text-sm font-medium">Copiar</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" disabled={!tex} onClick={() => copy(tex, text ? "Texto" : "LaTeX")} className="cursor-pointer">
                <Copy aria-hidden="true" />
                {text ? "Texto" : "LaTeX"}
              </Button>
              {!text && (
                <>
                  <Button type="button" variant="outline" size="sm" disabled={!tex} onClick={() => copy(`$${tex}$`, "LaTeX en línea")} className="cursor-pointer">
                    <Copy aria-hidden="true" />
                    {"$…$"}
                  </Button>
                  <Button type="button" variant="outline" size="sm" disabled={!tex} onClick={() => copy(`$$\n${tex}\n$$`, "LaTeX en bloque")} className="cursor-pointer">
                    <Copy aria-hidden="true" />
                    {"$$…$$"}
                  </Button>
                </>
              )}
            </div>
          </div>
          {!text && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Exportar la fórmula</p>
              <SelectField label="Fondo de la imagen" value={background} onChange={(v) => setBackground(v === "white" ? "white" : "transparent")} options={BACKGROUNDS} />
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" disabled={!exportable || busy} onClick={copyPng} className="cursor-pointer">
                  <ImageIcon aria-hidden="true" />
                  Copiar PNG
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={!exportable || busy} onClick={downloadPng} className="cursor-pointer">
                  <Download aria-hidden="true" />
                  PNG
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={!exportable || busy} onClick={downloadSvg} className="cursor-pointer">
                  <Download aria-hidden="true" />
                  SVG
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={!exportable || busy} onClick={copySvg} className="cursor-pointer">
                  <Copy aria-hidden="true" />
                  Copiar SVG
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={!exportable || busy} onClick={copyMathML} className="cursor-pointer">
                  <Copy aria-hidden="true" />
                  MathML (Word)
                </Button>
              </div>
            </div>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      <div className="space-y-1.5">
        <Label htmlFor="latex-source">{text ? "Escribe tu texto (Markdown, con fórmulas entre $…$ y $$…$$)" : "Escribe tu LaTeX"}</Label>
        <Textarea
          id="latex-source"
          ref={area}
          value={values.tex}
          onChange={(event) => {
            setValue("tex", event.target.value)
            setRestored(false)
          }}
          onKeyDown={onKeyDown}
          rows={6}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="font-mono"
          aria-invalid={rendered?.error ? true : undefined}
          aria-describedby="latex-status"
        />
        <p className="text-xs text-muted-foreground">
          Atajos: <kbd className="rounded border px-1">Alt</kbd>+<kbd className="rounded border px-1">F</kbd> fracción, <kbd className="rounded border px-1">R</kbd> raíz, <kbd className="rounded border px-1">P</kbd> potencia, <kbd className="rounded border px-1">B</kbd> subíndice,{" "}
          <kbd className="rounded border px-1">S</kbd> sumatorio, <kbd className="rounded border px-1">I</kbd> integral, <kbd className="rounded border px-1">L</kbd> límite, <kbd className="rounded border px-1">M</kbd> matriz. <kbd className="rounded border px-1">Ctrl</kbd>+<kbd className="rounded border px-1">Intro</kbd> copia el LaTeX.
          {restored && " Se ha recuperado tu último borrador (se guarda solo en este navegador)."}
        </p>
      </div>

      <div aria-live="polite" id="latex-status" className="rounded-xl border bg-card p-4">
        <p className="mb-2 text-xs text-muted-foreground">Vista previa</p>
        {text ? (
          values.tex.trim() ? (
            <RichText content={values.tex} variant="full" />
          ) : (
            <p className="text-sm text-muted-foreground">Escribe algo de texto para verlo aquí.</p>
          )
        ) : rendered?.html != null ? (
          <div className="overflow-x-auto overflow-y-hidden" dangerouslySetInnerHTML={{ __html: rendered.html }} />
        ) : rendered?.error != null ? (
          <p role="alert" className="font-mono text-sm break-words text-destructive">
            {rendered.error}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Escribe algo de LaTeX para verlo aquí.</p>
        )}
      </div>

      <Tabs defaultValue={SNIPPET_GROUPS[0].title} className="rounded-xl border bg-card p-3">
        <TabsList className="grid w-full grid-cols-4">
          {SNIPPET_GROUPS.map((group) => (
            <TabsTrigger key={group.title} value={group.title} className="cursor-pointer px-1 text-[13px] sm:text-sm">
              {TAB_LABEL[group.title] ?? group.title}
            </TabsTrigger>
          ))}
        </TabsList>
        {SNIPPET_GROUPS.map((group) => (
          <TabsContent key={group.title} value={group.title} className="mt-1 flex flex-wrap gap-1">
            {group.snippets.map((snippet) => (
              <Button
                key={snippet.title}
                type="button"
                variant="ghost"
                size="sm"
                title={shortcutOf(snippet.title) ? `${snippet.title} (${shortcutOf(snippet.title)})` : snippet.title}
                aria-label={snippet.title}
                aria-keyshortcuts={shortcutOf(snippet.title) ?? undefined}
                onClick={() => insert(snippet.insert)}
                className="h-8 min-w-8 cursor-pointer px-2 font-normal"
              >
                {snippet.label}
              </Button>
            ))}
          </TabsContent>
        ))}
      </Tabs>
    </ToolLayout>
  )
}
