"use client"

import { useRef, useState } from "react"
import { AlertCircle, ArrowDown, ArrowUp, FileJson, Loader2, Plus, Trash2, Upload } from "lucide-react"
import { ChuletaSections } from "@/components/cheatsheets/cheatsheet-sections"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SubjectUnitPicker } from "@/components/ui/subject-unit-picker"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  ACCESS_LEVELS,
  BLOCK_LABELS,
  BLOCK_TYPES,
  CHEATSHEET_JSON_TEMPLATE,
  LIMITS,
  collectIssues,
  draftSections,
  draftToJson,
  newBlock,
  newSection,
  normalizeSections,
  parseCheatsheetJson,
  type BlockType,
  type CheatsheetAccess,
  type CheatsheetDraft,
  type DraftIssue,
  type ParseError,
} from "@/lib/cheatsheet"
import { ACCESS_LEVEL_LABELS } from "@/lib/pdf-access"
import { cn } from "@/lib/utils"

// Formulario de una chuleta (#379), el mismo para importarla y para editarla: datos (asignatura, tema, acceso,
// publicar), contenido por secciones y bloques, o el JSON equivalente, y una vista previa tal como se verá. Los
// textos son Markdown con LaTeX. Valida lo mismo que el back antes de enviar (límites, vacíos); los 400 que aun así
// lleguen traen el campo y se muestran tal cual.

export type CheatsheetFormValue = {
  draft: CheatsheetDraft
  subjectId: number | null
  subjectUnitId: number | null
  accessLevel: CheatsheetAccess
  // Solo al importar: publicarla al momento (por defecto oculta).
  publish: boolean
}

const MAX_FILE_BYTES = 2 * 1024 * 1024

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  next.splice(to, 0, next.splice(from, 1)[0])
  return next
}

function Counter({ value, max }: { value: number; max: number }) {
  return <span className={cn("text-xs tabular-nums text-muted-foreground", value > max && "font-medium text-destructive")}>{value}/{max}</span>
}

export function CheatsheetForm({
  initial,
  mode,
  submitting,
  submitLabel,
  onSubmit,
  error,
}: {
  initial: CheatsheetFormValue
  mode: "import" | "edit"
  submitting: boolean
  submitLabel: string
  onSubmit: (value: CheatsheetFormValue) => void
  // Error del back de la última petición (con el campo ya traducido).
  error?: string | null
}) {
  const [value, setValue] = useState(initial)
  const [tab, setTab] = useState<"form" | "json" | "preview">("form")
  const [jsonText, setJsonText] = useState("")
  const [jsonBaseline, setJsonBaseline] = useState("")
  const [jsonError, setJsonError] = useState<ParseError | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [issues, setIssues] = useState<DraftIssue[] | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const { draft } = value
  const setDraft = (next: CheatsheetDraft) => setValue((current) => ({ ...current, draft: next }))
  const setSection = (index: number, patch: Partial<CheatsheetDraft["sections"][number]>) =>
    setDraft({ ...draft, sections: draft.sections.map((section, i) => (i === index ? { ...section, ...patch } : section)) })
  const setBlock = (s: number, b: number, patch: Partial<CheatsheetDraft["sections"][number]["blocks"][number]>) =>
    setSection(s, { blocks: draft.sections[s].blocks.map((block, j) => (j === b ? { ...block, ...patch } : block)) })

  // JSON -> formulario. Devuelve el valor ya aplicado, o null si el texto no vale (y se queda en la pestaña).
  const applyJson = (): CheatsheetFormValue | null => {
    if (jsonText === jsonBaseline) return value
    const result = parseCheatsheetJson(jsonText)
    if (result.error) {
      setJsonError(result.error)
      return null
    }
    setJsonError(null)
    setWarnings(result.warnings)
    const next: CheatsheetFormValue = {
      ...value,
      draft: result.draft,
      // Lo que el JSON traiga de asignatura, tema, acceso y publicación es un valor de partida.
      ...(result.hints.subjectId != null && { subjectId: result.hints.subjectId, subjectUnitId: result.hints.subjectUnitId ?? null }),
      ...(result.hints.accessLevel && { accessLevel: result.hints.accessLevel }),
      ...(mode === "import" && result.hints.publish != null && { publish: result.hints.publish }),
    }
    setValue(next)
    setJsonBaseline(jsonText)
    return next
  }

  const changeTab = (next: string) => {
    if (next === tab) return
    if (tab === "json" && !applyJson()) return
    if (next === "json") {
      const text = draftToJson(draft)
      setJsonText(text)
      setJsonBaseline(text)
      setJsonError(null)
    }
    setTab(next as typeof tab)
  }

  const readFile = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) {
      setJsonError({ message: "El archivo pesa demasiado (el máximo son 2 MB)." })
      return
    }
    setJsonText(await file.text())
    setJsonError(null)
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const current = tab === "json" ? applyJson() : value
    if (!current) return
    const found = collectIssues(current.draft)
    if (current.subjectId == null) found.unshift({ path: ["subjectId"], sectionIndex: null, full: "Elige una asignatura" })
    setIssues(found)
    if (found.length > 0) return
    onSubmit(current)
  }

  const totalBlocks = draft.sections.reduce((n, section) => n + section.blocks.length, 0)

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="space-y-4 rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Datos</h2>
        <SubjectUnitPicker
          subjectId={value.subjectId}
          subjectUnitId={value.subjectUnitId}
          onSubjectChange={(id) => setValue((current) => ({ ...current, subjectId: id, subjectUnitId: null }))}
          onSubjectUnitChange={(id) => setValue((current) => ({ ...current, subjectUnitId: id }))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="cs-access">Quién la lee entera</Label>
            <Select value={value.accessLevel} onValueChange={(level) => setValue((current) => ({ ...current, accessLevel: level as CheatsheetAccess }))}>
              <SelectTrigger id="cs-access" className="w-full cursor-pointer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ACCESS_LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {ACCESS_LEVEL_LABELS[level]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">«Cualquiera» la lleva entera en el HTML (Google la indexa); con cuenta solo lleva índice.</p>
          </div>
          {mode === "import" && (
            <div className="flex items-start gap-3 pt-6">
              <Switch id="cs-publish" checked={value.publish} onCheckedChange={(publish) => setValue((current) => ({ ...current, publish }))} />
              <div className="space-y-0.5">
                <Label htmlFor="cs-publish">Publicarla al importar</Label>
                <p className="text-xs text-muted-foreground">Por defecto nace oculta; la publicas después desde la asignatura. Publicar no avisa a nadie.</p>
              </div>
            </div>
          )}
        </div>
      </section>

      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList>
          <TabsTrigger value="form" className="cursor-pointer px-4">Formulario</TabsTrigger>
          <TabsTrigger value="json" className="cursor-pointer px-4">JSON</TabsTrigger>
          <TabsTrigger value="preview" className="cursor-pointer px-4">Vista previa</TabsTrigger>
        </TabsList>

        <TabsContent value="form" className="space-y-4 pt-2">
          <div className="grid gap-2">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="cs-title">Título</Label>
              <Counter value={[...draft.title.trim()].length} max={LIMITS.title} />
            </div>
            <Input id="cs-title" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Variables aleatorias discretas" />
          </div>
          <div className="grid gap-2">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="cs-description">Descripción (opcional)</Label>
              <Counter value={[...draft.description.trim()].length} max={LIMITS.description} />
            </div>
            <Textarea id="cs-description" rows={2} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
          </div>

          <ol className="space-y-4">
            {draft.sections.map((section, s) => (
              <li key={s} id={`cs-section-${s}`} className="space-y-3 rounded-xl border bg-card p-4">
                <div className="flex items-end gap-2">
                  <div className="grid flex-1 gap-1.5">
                    <Label htmlFor={`cs-s${s}-title`} className="text-xs text-muted-foreground">Sección {s + 1}</Label>
                    <Input id={`cs-s${s}-title`} value={section.title} onChange={(event) => setSection(s, { title: event.target.value })} placeholder="Distribuciones discretas" />
                  </div>
                  <Button type="button" variant="ghost" size="icon" className="cursor-pointer" aria-label={`Subir la sección ${s + 1}`} disabled={s === 0} onClick={() => setDraft({ ...draft, sections: move(draft.sections, s, s - 1) })}>
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="cursor-pointer" aria-label={`Bajar la sección ${s + 1}`} disabled={s === draft.sections.length - 1} onClick={() => setDraft({ ...draft, sections: move(draft.sections, s, s + 1) })}>
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="cursor-pointer text-destructive hover:text-destructive" aria-label={`Quitar la sección ${s + 1}`} onClick={() => setDraft({ ...draft, sections: draft.sections.filter((_, i) => i !== s) })}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <ol className="space-y-3">
                  {section.blocks.map((block, b) => (
                    <li key={b} className="space-y-2 rounded-lg border bg-background p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Select value={block.type} onValueChange={(type) => setBlock(s, b, { type: type as BlockType })}>
                          <SelectTrigger aria-label={`Tipo del bloque ${b + 1} de la sección ${s + 1}`} className="h-8 w-40 cursor-pointer">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {BLOCK_TYPES.map((type) => (
                              <SelectItem key={type} value={type}>{BLOCK_LABELS[type]}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input aria-label={`Título del bloque ${b + 1} de la sección ${s + 1} (opcional)`} className="h-8 min-w-40 flex-1" value={block.title} onChange={(event) => setBlock(s, b, { title: event.target.value })} placeholder="Título (opcional)" />
                        <Button type="button" variant="ghost" size="icon" className="size-8 cursor-pointer" aria-label={`Subir el bloque ${b + 1}`} disabled={b === 0} onClick={() => setSection(s, { blocks: move(section.blocks, b, b - 1) })}>
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="size-8 cursor-pointer" aria-label={`Bajar el bloque ${b + 1}`} disabled={b === section.blocks.length - 1} onClick={() => setSection(s, { blocks: move(section.blocks, b, b + 1) })}>
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="size-8 cursor-pointer text-destructive hover:text-destructive" aria-label={`Quitar el bloque ${b + 1}`} onClick={() => setSection(s, { blocks: section.blocks.filter((_, j) => j !== b) })}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <Textarea id={`cs-s${s}-b${b}`} aria-label={`Contenido del bloque ${b + 1} de la sección ${s + 1}`} rows={3} className="font-mono text-[13px]" value={block.content} onChange={(event) => setBlock(s, b, { content: event.target.value })} placeholder={"Markdown con LaTeX: $P(X=k)=\\binom{n}{k}p^k(1-p)^{n-k}$"} />
                      <div className="flex justify-end">
                        <Counter value={[...block.content.trim()].length} max={LIMITS.blockContent} />
                      </div>
                    </li>
                  ))}
                </ol>
                <Button type="button" variant="outline" size="sm" className="cursor-pointer" disabled={section.blocks.length >= LIMITS.blocksPerSection} onClick={() => setSection(s, { blocks: [...section.blocks, newBlock()] })}>
                  <Plus className="h-4 w-4" />
                  Añadir bloque
                </Button>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" className="cursor-pointer" disabled={draft.sections.length >= LIMITS.sections} onClick={() => setDraft({ ...draft, sections: [...draft.sections, newSection()] })}>
              <Plus className="h-4 w-4" />
              Añadir sección
            </Button>
            <span className="text-xs text-muted-foreground">
              {draft.sections.length} de {LIMITS.sections} secciones · {totalBlocks} bloques
            </span>
          </div>
        </TabsContent>

        <TabsContent value="json" className="space-y-3 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" />
              Elegir un .json
            </Button>
            <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => { setJsonText(CHEATSHEET_JSON_TEMPLATE); setJsonError(null) }}>
              <FileJson className="h-4 w-4" />
              Cargar la plantilla
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void readFile(file); event.target.value = "" }} />
            <span className="text-xs text-muted-foreground">
              El formato y el prompt para generarla con Claude están en <code>docs/chuletas/</code>.
            </span>
          </div>
          <Textarea aria-label="JSON de la chuleta" rows={22} spellCheck={false} className="font-mono text-[12.5px]" value={jsonText} onChange={(event) => { setJsonText(event.target.value); setJsonError(null) }} placeholder='{ "title": "…", "sections": [ { "title": "…", "blocks": [ { "type": "formula", "content": "$…$" } ] } ] }' />
          {jsonError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{jsonError.message}</AlertTitle>
              {jsonError.line != null && <AlertDescription>Línea {jsonError.line}, columna {jsonError.column}.</AlertDescription>}
            </Alert>
          )}
          <p className="text-xs text-muted-foreground">Al pasar a otra pestaña o al guardar se lee el JSON; si trae asignatura, tema o acceso, se usan como valor de partida.</p>
        </TabsContent>

        <TabsContent value="preview" className="pt-2">
          {draft.sections.some((section) => section.blocks.some((block) => block.content.trim())) ? (
            <div className="rounded-xl border bg-card p-4">
              <h2 className="mb-4 text-xl font-bold tracking-tight">{draft.title || "Sin título"}</h2>
              <ChuletaSections sections={normalizeSections(draftSections(draft)).filter((section) => section.blocks.length > 0)} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Escribe algún bloque para ver cómo quedará.</p>
          )}
        </TabsContent>
      </Tabs>

      {warnings.length > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Avisos al leer el JSON</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4">{warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
          </AlertDescription>
        </Alert>
      )}

      {issues && issues.length > 0 && (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{issues.length === 1 ? "Hay 1 problema" : `Hay ${issues.length} problemas`} antes de guardar</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4">
              {issues.slice(0, 12).map((found) => <li key={found.full}>{found.full}</li>)}
              {issues.length > 12 && <li>…y {issues.length - 12} más.</li>}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>No se ha podido guardar</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex justify-end">
        <Button type="submit" className="cursor-pointer" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Guardando…
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  )
}
