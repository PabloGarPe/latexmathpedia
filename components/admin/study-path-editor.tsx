"use client"

import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, Pencil, Plus, Search, Sparkles, X } from "lucide-react"
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { ConfirmDialog } from "@/components/admin/confirm-dialog"
import { StepSheet, type StepSheetKind } from "@/components/subjects/step-sheet"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { DIFFICULTY_LABEL } from "@/components/ui/quiz-difficulty-badge"
import { Switch } from "@/components/ui/switch"
import { Segmented } from "@/components/quizzes/segmented"
import { useSaveStudyPath } from "@/hooks/api/use-study-path"
import { useToast } from "@/hooks/use-toast"
import type { CheatsheetDto } from "@/lib/api/cheatsheets"
import type { QuizDto } from "@/lib/api/quizzes"
import type { StudyPathStepDto } from "@/lib/api/study-path"
import type { DisplayPdf } from "@/lib/content/types"
import { normalizeForSearch } from "@/lib/pdf-search"
import {
  SIMULATION_MAX_MINUTES,
  SIMULATION_MAX_QUESTIONS,
  SIMULATION_MIN_MINUTES,
  SIMULATION_MIN_QUESTIONS,
  suggestedMinutes,
} from "@/lib/simulation"
import {
  DEFAULT_MIN_SCORE,
  MAX_CLOSING_STEPS,
  MAX_NOTE_LENGTH,
  MAX_UNIT_STEPS,
  cheatsheetFitsTarget,
  draftFromStep,
  newSimulationDraft,
  proposeOrder,
  simulationDetail,
  stepKey,
  toSavePayload,
  validateDrafts,
  type DraftStep,
  type ToolInfo,
} from "@/lib/study-path"
import { cn } from "@/lib/utils"

// Un tema (id) o el cierre de la asignatura (id null).
export type StudyPathTarget = { unitId: number | null; title: string }

const stepSchema = z
  .object({
    kind: z.enum(["PDF", "QUIZ", "TOOL", "CHEATSHEET", "SIMULATION"]),
    pdfId: z.number().nullish(),
    quizId: z.number().nullish(),
    toolSlug: z.string().nullish(),
    cheatSheetId: z.number().nullish(),
    questionCount: z.number({ message: "Pon un número" }).nullish(),
    timeLimitMinutes: z.number({ message: "Pon un número" }).nullish(),
    note: z.string().refine((value) => [...value.trim()].length <= MAX_NOTE_LENGTH, `Máximo ${MAX_NOTE_LENGTH} caracteres`),
    optional: z.boolean(),
    minScore: z
      .number({ message: "Pon un número" })
      .min(0, "De 0 a 10")
      .max(10, "De 0 a 10")
      .refine((value) => Number.isInteger(value * 2), "En pasos de 0,5"),
  })
  // Los límites del simulacro (#460) solo cuentan en ese tipo de paso: en los demás los campos ni se ven.
  .superRefine((step, ctx) => {
    if (step.kind !== "SIMULATION") return
    const count = step.questionCount
    if (count == null || !Number.isInteger(count) || count < SIMULATION_MIN_QUESTIONS || count > SIMULATION_MAX_QUESTIONS) {
      ctx.addIssue({ code: "custom", path: ["questionCount"], message: `De ${SIMULATION_MIN_QUESTIONS} a ${SIMULATION_MAX_QUESTIONS}` })
    }
    const minutes = step.timeLimitMinutes
    if (minutes != null && (!Number.isInteger(minutes) || minutes < SIMULATION_MIN_MINUTES || minutes > SIMULATION_MAX_MINUTES)) {
      ctx.addIssue({ code: "custom", path: ["timeLimitMinutes"], message: `De ${SIMULATION_MIN_MINUTES} a ${SIMULATION_MAX_MINUTES}` })
    }
  })
const formSchema = z.object({ steps: z.array(stepSchema) })
type FormValues = z.infer<typeof formSchema>

type Info = { title: string; meta: string; kind: StepSheetKind; subjectId?: number; hidden?: boolean }

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  subjectId: number
  target: StudyPathTarget | null
  // Pasos guardados ahora (la ruta del admin, con los tests ocultos).
  steps: StudyPathStepDto[]
  pdfs: DisplayPdf[]
  // Todos los tests de la asignatura, ocultos incluidos.
  quizzes: QuizDto[]
  // Herramientas de la asignatura (y las que ya salen en pasos), con título.
  tools: ToolInfo[]
  // Todas las chuletas de la asignatura, ocultas incluidas.
  cheatsheets: CheatsheetDto[]
}

// Editor de la ruta de un tema o del cierre (#391): a la izquierda el contenido disponible, a la derecha los
// pasos, que se reordenan con el asa. Guardar reemplaza la ruta entera en el back; «Quitar la ruta» envía `[]`.
export function StudyPathEditor({ open, onOpenChange, target, ...props }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(920px,94vh)] max-w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[1040px]">
        {target && <EditorBody key={`${target.unitId}`} target={target} onClose={() => onOpenChange(false)} {...props} />}
      </DialogContent>
    </Dialog>
  )
}

function EditorBody({ target, onClose, subjectId, steps, pdfs, quizzes, tools, cheatsheets }: Omit<Props, "open" | "onOpenChange"> & { target: StudyPathTarget; onClose: () => void }) {
  const toast = useToast()
  const save = useSaveStudyPath(subjectId)
  const closing = target.unitId == null
  const limit = closing ? MAX_CLOSING_STEPS : MAX_UNIT_STEPS

  const { control, register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { steps: steps.map(draftFromStep) },
  })
  const { fields, append, remove, move, replace } = useFieldArray({ control, name: "steps" })
  const values = useWatch({ control, name: "steps" })
  const [openId, setOpenId] = useState<string | null>(null)
  const [scope, setScope] = useState<"unit" | "all">(closing ? "all" : "unit")
  const [query, setQuery] = useState("")
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  // Título, tipo y tema de cada contenido, para pintar los pasos y la lista de disponibles.
  const infoByKey = useMemo(() => {
    const map = new Map<string, Info & { unitId: number | null }>()
    // El simulacro es del cierre de la asignatura y no es contenido de la asignatura: va el primero de la lista.
    if (closing) map.set("simulation", { title: "Simulacro de examen", meta: "Preguntas al azar de los tests de la asignatura", kind: "simulation", subjectId, unitId: null })
    for (const pdf of pdfs) {
      map.set(`pdf:${pdf.id}`, { title: pdf.title, meta: "Apuntes", kind: "pdf", subjectId, unitId: pdf.subjectUnitId ?? null })
    }
    for (const quiz of quizzes) {
      if (quiz.id == null) continue
      const difficulty = quiz.difficulty ? (DIFFICULTY_LABEL[quiz.difficulty] ?? quiz.difficulty) : ""
      map.set(`quiz:${quiz.id}`, { title: quiz.name ?? "", meta: `Test${difficulty ? ` · ${difficulty}` : ""}`, kind: "quiz", subjectId, hidden: quiz.visible === false, unitId: quiz.subjectUnit?.id ?? null })
    }
    for (const tool of tools) map.set(`tool:${tool.slug}`, { title: tool.title, meta: "Herramienta", kind: "tool", subjectId, unitId: null })
    // El back (#198) solo acepta una chuleta de este mismo tema o sin tema, y en el cierre solo sin tema.
    for (const cheatsheet of cheatsheets) {
      if (cheatsheet.id == null || !cheatsheetFitsTarget({ subjectUnitId: cheatsheet.subjectUnit?.id }, target.unitId)) continue
      map.set(`cheatsheet:${cheatsheet.id}`, { title: cheatsheet.title ?? "", meta: "Chuleta", kind: "cheatsheet", subjectId, hidden: cheatsheet.visible === false, unitId: cheatsheet.subjectUnit?.id ?? null })
    }
    return map
  }, [pdfs, quizzes, tools, cheatsheets, subjectId, closing, target.unitId])

  const inRoute = useMemo(() => new Set((values ?? []).map((value) => stepKey(value))), [values])
  const draftOf = (key: string): DraftStep => {
    const [kind, id] = key.split(":")
    const base = { note: "", optional: false, minScore: DEFAULT_MIN_SCORE }
    if (kind === "pdf") return { ...base, kind: "PDF", pdfId: Number(id) }
    if (kind === "quiz") return { ...base, kind: "QUIZ", quizId: Number(id) }
    if (kind === "cheatsheet") return { ...base, kind: "CHEATSHEET", cheatSheetId: Number(id) }
    if (kind === "simulation") return newSimulationDraft()
    return { ...base, kind: "TOOL", toolSlug: id }
  }

  const available = useMemo(() => {
    const tokens = normalizeForSearch(query.trim()).split(/\s+/).filter(Boolean)
    return [...infoByKey.entries()].filter(([, info]) => {
      if (scope === "unit" && (info.kind === "tool" || info.unitId !== target.unitId)) return false
      const haystack = normalizeForSearch(`${info.title} ${info.meta}`)
      return tokens.every((token) => haystack.includes(token))
    })
  }, [infoByKey, scope, query, target.unitId])

  // «Proponer orden» no mete exámenes (#378): son de toda la asignatura, no un paso de estudio de un tema. A mano sí.
  const unitPdfs = pdfs.filter((pdf) => pdf.kind !== "EXAM" && (pdf.subjectUnitId ?? null) === target.unitId)
  const unitQuizzes = quizzes.filter((quiz) => (quiz.subjectUnit?.id ?? null) === target.unitId)

  const asInfo = (cheatsheet: CheatsheetDto) => ({ id: cheatsheet.id as number, title: cheatsheet.title ?? "", subjectUnitId: cheatsheet.subjectUnit?.id ?? null, visible: cheatsheet.visible !== false })
  const unitCheatsheets = cheatsheets.filter((cheatsheet) => cheatsheet.id != null && (cheatsheet.subjectUnit?.id ?? null) === target.unitId).map(asInfo)
  const generalCheatsheets = cheatsheets.filter((cheatsheet) => cheatsheet.id != null && cheatsheet.subjectUnit?.id == null).map(asInfo)

  const propose = () => {
    const proposal = proposeOrder(
      { pdfs: unitPdfs, quizzes: unitQuizzes, cheatsheets: unitCheatsheets },
      { pdfs: pdfs.filter((pdf) => pdf.kind !== "EXAM" && pdf.subjectUnitId == null), cheatsheets: generalCheatsheets },
      limit,
    )
    replace(proposal)
    setOpenId(null)
    setFormError(null)
    toast.success(proposal.length > 0 ? "Orden propuesto: revísalo y guarda." : "No hay contenido en este tema con el que proponer un orden.")
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    move(
      fields.findIndex((field) => field.id === active.id),
      fields.findIndex((field) => field.id === over.id),
    )
  }

  const persist = async (drafts: DraftStep[], done: string) => {
    try {
      await save.mutateAsync({ unitId: target.unitId, steps: toSavePayload(drafts) })
      toast.success(done)
      onClose()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No se pudo guardar la ruta.")
    }
  }

  const submit = handleSubmit(
    async (form) => {
      const drafts = form.steps as DraftStep[]
      const problem = validateDrafts(drafts, limit, closing)
      setFormError(problem)
      if (!problem) await persist(drafts, drafts.length === 0 ? "Ruta quitada." : "Ruta guardada.")
    },
    // Abre el primer paso con errores para que se vean.
    (errors) => {
      const index = (errors.steps as unknown[] | undefined)?.findIndex(Boolean) ?? -1
      if (index >= 0) setOpenId(fields[index]?.id ?? null)
    },
  )

  const atLimit = fields.length >= limit

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <header className="space-y-1 border-b px-6 pb-4 pt-5 pr-12">
        <DialogTitle className="text-[19px] font-bold">{closing ? "Cierre de la asignatura" : `Ruta · ${target.title}`}</DialogTitle>
        <DialogDescription>
          {closing
            ? "Pasos después del último tema: simulacro, exámenes resueltos…"
            : "Elige qué contenido forma el camino y en qué orden. Lo que no añadas sigue en el tema, en «Más material»."}
        </DialogDescription>
      </header>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,2fr)_minmax(0,3fr)] md:grid-cols-[380px_1fr] md:grid-rows-1">
        <section aria-labelledby="path-avail" className="flex min-h-0 flex-col gap-3 border-b bg-muted/30 p-4 md:border-b-0 md:border-r md:p-5">
          <h2 id="path-avail" className="text-sm font-semibold">
            Contenido disponible
          </h2>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar apuntes, chuletas o tests" aria-label="Buscar contenido" className="bg-card pl-9" />
          </div>
          {!closing && (
            <Segmented
              label="Origen del contenido"
              value={scope}
              onChange={setScope}
              options={[
                { value: "unit", label: "Este tema" },
                { value: "all", label: "Toda la asignatura" },
              ]}
              className="self-start"
            />
          )}
          <ul className="m-0 flex min-h-0 flex-1 list-none flex-col gap-1.5 overflow-y-auto p-0">
            {available.map(([key, info]) => {
              const added = inRoute.has(key)
              return (
                <li key={key} className={cn("flex items-center gap-2.5 rounded-lg border bg-card px-2 py-1.5", added && "opacity-60")}>
                  <Sheet info={info} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[13.5px] font-medium">{info.title}</span>
                    <span className="truncate text-[11.5px] text-muted-foreground">
                      {info.meta}
                      {info.hidden && " · Oculto"}
                    </span>
                  </span>
                  {added ? (
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">En la ruta</span>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-[30px] shrink-0 cursor-pointer"
                      disabled={atLimit}
                      aria-label={`Añadir ${info.title} a la ruta`}
                      onClick={() => append(draftOf(key))}
                    >
                      <Plus className="size-4" />
                    </Button>
                  )}
                </li>
              )
            })}
            {available.length === 0 && <li className="px-1 py-3 text-sm text-muted-foreground">No hay contenido que coincida.</li>}
          </ul>
        </section>

        <section aria-labelledby="path-steps" className="flex min-h-0 flex-col gap-2.5 p-4 md:p-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 id="path-steps" className="text-sm font-semibold">
              Pasos ({fields.length}/{limit})
            </h2>
            {fields.length > 1 && <span className="text-[12.5px] text-muted-foreground">Arrastra por el asa para reordenar</span>}
            {!closing && (
              <Button type="button" variant="outline" size="sm" className="ml-auto cursor-pointer" onClick={propose}>
                <Sparkles className="size-3.5" />
                Proponer orden
              </Button>
            )}
          </div>

          {fields.length === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              Todavía no hay pasos. Añade contenido desde la lista{closing ? "" : " o pulsa «Proponer orden»"}.
            </p>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={fields.map((field) => field.id)} strategy={verticalListSortingStrategy}>
                <ol className="m-0 flex min-h-0 flex-1 list-none flex-col gap-1.5 overflow-y-auto p-0">
                  {fields.map((field, index) => {
                    const value = values?.[index] ?? field
                    const key = stepKey(value)
                    const info: Info = infoByKey.get(key) ?? { title: "Contenido no disponible", meta: "", kind: "pdf" }
                    const expanded = openId === field.id
                    const errors = formState.errors.steps?.[index]
                    return (
                      <SortableStep key={field.id} id={field.id} expanded={expanded}>
                        {(handle) => (
                          <>
                            <div className="flex items-center gap-2.5">
                              {handle}
                              <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2 text-[11.5px] font-semibold text-muted-foreground", value.optional ? "border-dashed" : "border-solid")}>
                                {index + 1}
                              </span>
                              <Sheet info={info} />
                              <span className="flex min-w-0 flex-1 flex-col">
                                <span className="truncate text-[13.5px] font-semibold">{info.title}</span>
                                <span className="truncate text-[11.5px] text-muted-foreground">
                                  {value.kind === "SIMULATION" ? simulationDetail(value.questionCount, value.timeLimitMinutes) : info.meta}
                                  {value.note?.trim() ? ` · «${value.note.trim()}»` : " · sin nota"}
                                </span>
                              </span>
                              {(value.kind === "QUIZ" || value.kind === "SIMULATION") && <Tag>Mínimo {String(value.minScore).replace(".", ",")}</Tag>}
                              {value.optional && <Tag strong>Opcional</Tag>}
                              {info.hidden && <Tag>Oculto</Tag>}
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-[30px] shrink-0 cursor-pointer text-muted-foreground"
                                aria-label={`Editar el paso ${index + 1}`}
                                aria-expanded={expanded}
                                onClick={() => setOpenId(expanded ? null : field.id)}
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-[30px] shrink-0 cursor-pointer text-muted-foreground"
                                aria-label={`Quitar ${info.title} de la ruta`}
                                onClick={() => remove(index)}
                              >
                                <X className="size-4" />
                              </Button>
                            </div>
                            {expanded && (
                              <div className="grid gap-3 pb-1 pt-3 sm:grid-cols-[1fr_130px_130px] sm:items-end sm:pl-[62px]">
                                <div className="grid gap-1.5">
                                  <Label htmlFor={`note-${field.id}`} className="block leading-snug">
                                    Nota para el alumno <span className="font-normal text-muted-foreground">(opcional, {MAX_NOTE_LENGTH} caracteres)</span>
                                  </Label>
                                  <Input id={`note-${field.id}`} {...register(`steps.${index}.note`)} aria-invalid={!!errors?.note} />
                                  {errors?.note && <p className="text-xs text-destructive">{errors.note.message}</p>}
                                </div>
                                {value.kind === "QUIZ" || value.kind === "SIMULATION" ? (
                                  <div className="grid gap-1.5">
                                    <Label htmlFor={`min-${field.id}`}>Nota mínima</Label>
                                    <Input id={`min-${field.id}`} type="number" min={0} max={10} step={0.5} {...register(`steps.${index}.minScore`, { valueAsNumber: true })} aria-invalid={!!errors?.minScore} />
                                    {errors?.minScore && <p className="text-xs text-destructive">{errors.minScore.message}</p>}
                                  </div>
                                ) : (
                                  <span />
                                )}
                                <Controller
                                  control={control}
                                  name={`steps.${index}.optional`}
                                  render={({ field: optional }) => (
                                    <label className="flex h-9 items-center gap-2 text-sm font-medium">
                                      <Switch checked={optional.value} onCheckedChange={optional.onChange} />
                                      Opcional
                                    </label>
                                  )}
                                />
                                {value.kind === "SIMULATION" && (
                                  <div className="grid gap-3 sm:col-span-3 sm:grid-cols-[130px_1fr] sm:items-end">
                                    <div className="grid gap-1.5">
                                      <Label htmlFor={`count-${field.id}`}>Preguntas</Label>
                                      <Input
                                        id={`count-${field.id}`}
                                        type="number"
                                        min={SIMULATION_MIN_QUESTIONS}
                                        max={SIMULATION_MAX_QUESTIONS}
                                        step={1}
                                        {...register(`steps.${index}.questionCount`, { valueAsNumber: true })}
                                        aria-invalid={!!errors?.questionCount}
                                      />
                                      {errors?.questionCount && <p className="text-xs text-destructive">{errors.questionCount.message}</p>}
                                    </div>
                                    <Controller
                                      control={control}
                                      name={`steps.${index}.timeLimitMinutes`}
                                      render={({ field: limitField }) => (
                                        <div className="flex flex-wrap items-end gap-3">
                                          <label className="flex h-9 items-center gap-2 text-sm font-medium">
                                            <Switch
                                              checked={limitField.value != null}
                                              onCheckedChange={(on) => {
                                                const count = Number(value.questionCount)
                                                limitField.onChange(on ? suggestedMinutes(Number.isFinite(count) ? count : SIMULATION_MIN_QUESTIONS) : null)
                                              }}
                                            />
                                            Con límite de tiempo
                                          </label>
                                          {limitField.value != null && (
                                            <div className="grid w-[130px] gap-1.5">
                                              <Label htmlFor={`minutes-${field.id}`}>Minutos</Label>
                                              <Input
                                                id={`minutes-${field.id}`}
                                                type="number"
                                                min={SIMULATION_MIN_MINUTES}
                                                max={SIMULATION_MAX_MINUTES}
                                                step={1}
                                                value={Number.isNaN(limitField.value) ? "" : limitField.value}
                                                onChange={(event) => limitField.onChange(event.target.value === "" ? Number.NaN : Number(event.target.value))}
                                                aria-invalid={!!errors?.timeLimitMinutes}
                                              />
                                              {errors?.timeLimitMinutes && <p className="text-xs text-destructive">{errors.timeLimitMinutes.message}</p>}
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </SortableStep>
                    )
                  })}
                </ol>
              </SortableContext>
            </DndContext>
          )}
        </section>
      </div>

      <footer className="flex flex-wrap items-center gap-2.5 border-t px-6 py-3.5">
        {formError && (
          <p role="alert" className="basis-full text-sm text-destructive">
            {formError}
          </p>
        )}
        {steps.length > 0 && (
          <Button type="button" variant="outline" className="cursor-pointer text-destructive hover:text-destructive" onClick={() => setConfirmClear(true)}>
            Quitar la ruta
          </Button>
        )}
        <span className="hidden text-[12.5px] text-muted-foreground lg:inline">El progreso de los alumnos no se pierde: se calcula con lo que ya han hecho.</span>
        <Button type="button" variant="outline" className="ml-auto cursor-pointer" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" className="cursor-pointer" disabled={save.isPending}>
          Guardar ruta
        </Button>
      </footer>

      <ConfirmDialog
        open={confirmClear}
        onOpenChange={setConfirmClear}
        title={closing ? "¿Quitar el cierre?" : `¿Quitar la ruta de "${target.title}"?`}
        description="Los alumnos verán el contenido por secciones. El contenido no se borra, y el progreso de los alumnos se recalcula si vuelves a crear la ruta."
        confirmLabel="Quitar"
        onConfirm={() => persist([], closing ? "Cierre quitado." : "Ruta quitada.")}
      />
    </form>
  )
}

function Sheet({ info }: { info: Info }) {
  return <StepSheet kind={info.kind} subjectId={info.subjectId} />
}

function Tag({ children, strong }: { children: React.ReactNode; strong?: boolean }) {
  return (
    <span className={cn("hidden shrink-0 rounded-md px-1.5 text-[11px] font-medium leading-5 sm:inline", strong ? "bg-primary/10 text-foreground" : "bg-muted text-muted-foreground")}>
      {children}
    </span>
  )
}

// Fila arrastrable: solo el asa inicia el arrastre.
function SortableStep({ id, expanded, children }: { id: string; expanded: boolean; children: (handle: React.ReactNode) => React.ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("rounded-[10px] border bg-card px-2.5 py-2", expanded && "border-foreground/30 bg-muted/30", isDragging && "relative z-10 shadow-lg")}
    >
      {children(
        <Button
          ref={setActivatorNodeRef}
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
          aria-label="Reordenar el paso"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </Button>,
      )}
    </li>
  )
}
