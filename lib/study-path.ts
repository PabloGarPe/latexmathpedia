// Lógica pura de la ruta de estudio (#391): resolver los pasos contra el catálogo, estado de cada paso,
// el siguiente, lo que queda fuera de la ruta («Más material») y la propuesta de orden del editor.
// Sin dependencias del navegador, con imports relativos para poder probarla con `node --test`.
import type { QuizDto } from "./api/quizzes.ts"
import type { SaveStudyPathStepDto, StudyPathDto, StudyPathProgressDto, StudyPathStepDto, StudyPathSummaryDto } from "./api/study-path.ts"
import { cheatsheetHref } from "./cheatsheet.ts"
import {
  SIMULATION_MAX_MINUTES,
  SIMULATION_MAX_QUESTIONS,
  SIMULATION_MIN_MINUTES,
  SIMULATION_MIN_QUESTIONS,
  SIMULATION_DEFAULT_QUESTIONS,
  durationLabel,
  simulationHref,
  suggestedMinutes,
} from "./simulation.ts"

// Límites del back (backend#175 y #198): 30 pasos por tema y 15 en el cierre; la nota, 140 caracteres.
export const MAX_UNIT_STEPS = 30
export const MAX_CLOSING_STEPS = 15
export const MAX_NOTE_LENGTH = 140
export const DEFAULT_MIN_SCORE = 5

export type StepKind = StudyPathStepDto["kind"]

export type PdfInfo = { id: number; title: string; subjectUnitId?: number | null; description?: string | null }
// De una chuleta basta lo que el paso necesita (#459). `visible` false = oculta (solo la ve el admin).
export type CheatsheetInfo = { id: number; title: string; subjectUnitId?: number | null; visible?: boolean; accessLevel?: string | null }
// `summary` solo viaja cuando la herramienta sale en un tema (#441), que la enseña en su fila.
export type ToolInfo = { slug: string; title: string; summary?: string }

// Lo que la ficha ya tiene de la asignatura: de ahí salen títulos, dificultad y tema de cada paso.
export type PathCatalog = {
  pdf: (id: number) => PdfInfo | undefined
  quiz: (id: number) => QuizDto | undefined
  tool: (slug: string) => ToolInfo | undefined
  cheatsheet: (id: number) => CheatsheetInfo | undefined
  // Para el enlace del simulacro, que es de la asignatura.
  subjectId: number
  // Nombre del tema (null = «General»); undefined si no se conoce.
  unitName: (unitId: number | null) => string | undefined
}

export type ResolvedStep = {
  step: StudyPathStepDto
  kind: StepKind
  title: string
  href: string
  difficulty?: QuizDto["difficulty"]
  // Cuestionario o chuleta oculto (solo lo ve el admin).
  hidden: boolean
  // Nivel de acceso de una chuleta (PUBLIC se lee sin cuenta).
  accessLevel?: string | null
  // Segunda línea de un simulacro: «30 preguntas · 45 min».
  detail?: string
  // Tema de donde sale el contenido si no es el del paso (p. ej. la chuleta de «General»).
  fromUnit?: string
  subjectId?: number
}

export function stepKey(step: { kind: StepKind; pdfId?: number | null; quizId?: number | null; toolSlug?: string | null; cheatSheetId?: number | null }): string {
  if (step.kind === "PDF") return `pdf:${step.pdfId}`
  if (step.kind === "QUIZ") return `quiz:${step.quizId}`
  if (step.kind === "CHEATSHEET") return `cheatsheet:${step.cheatSheetId}`
  // Un simulacro por ruta: el cierre no tiene sentido con dos.
  if (step.kind === "SIMULATION") return "simulation"
  return `tool:${step.toolSlug}`
}

// «30 preguntas · 45 min» (o «sin límite de tiempo»).
export function simulationDetail(questionCount: number | null | undefined, timeLimitMinutes: number | null | undefined): string {
  const questions = `${questionCount ?? "?"} preguntas`
  return `${questions} · ${timeLimitMinutes != null ? durationLabel(timeLimitMinutes) : "sin límite de tiempo"}`
}

// Pasos de un tema (o del cierre, `unitId` null) listos para pintar. Los que apuntan a algo que ya no está
// en el catálogo (borrado, o un cuestionario oculto que este usuario no ve) se descartan.
export function resolveSteps(steps: StudyPathStepDto[], catalog: PathCatalog, unitId: number | null): ResolvedStep[] {
  const resolved: ResolvedStep[] = []
  for (const step of steps) {
    let item: Omit<ResolvedStep, "step" | "kind" | "fromUnit"> | undefined
    let contentUnit: number | null | undefined
    if (step.kind === "PDF" && step.pdfId != null) {
      const pdf = catalog.pdf(step.pdfId)
      if (pdf) {
        item = { title: pdf.title, href: `/apuntes/${pdf.id}`, hidden: false }
        contentUnit = pdf.subjectUnitId ?? null
      }
    } else if (step.kind === "QUIZ" && step.quizId != null) {
      const quiz = catalog.quiz(step.quizId)
      if (quiz) {
        item = { title: quiz.name ?? "", href: `/cuestionarios/${quiz.id}`, difficulty: quiz.difficulty, hidden: quiz.visible === false, subjectId: quiz.subject?.id }
        contentUnit = quiz.subjectUnit?.id ?? null
      }
    } else if (step.kind === "CHEATSHEET" && step.cheatSheetId != null) {
      const cheatsheet = catalog.cheatsheet(step.cheatSheetId)
      if (cheatsheet) {
        item = { title: cheatsheet.title, href: cheatsheetHref(cheatsheet.id), hidden: cheatsheet.visible === false, accessLevel: cheatsheet.accessLevel }
        contentUnit = cheatsheet.subjectUnitId ?? null
      }
    } else if (step.kind === "SIMULATION") {
      item = {
        title: "Simulacro de examen",
        href: simulationHref(catalog.subjectId, { questionCount: step.questionCount, timeLimitMinutes: step.timeLimitMinutes }),
        hidden: false,
        detail: simulationDetail(step.questionCount, step.timeLimitMinutes),
      }
    } else if (step.kind === "TOOL" && step.toolSlug) {
      const tool = catalog.tool(step.toolSlug)
      if (tool) item = { title: tool.title, href: `/herramientas/${tool.slug}`, hidden: false }
    }
    if (!item) continue
    const fromUnit = unitId != null && contentUnit !== undefined && contentUnit !== unitId ? catalog.unitName(contentUnit) : undefined
    resolved.push({ step, kind: step.kind, fromUnit, ...item })
  }
  return resolved
}

export type StepState = "done" | "started" | "todo" | "none"
export type StepProgress = { state: "DONE" | "STARTED"; bestScore?: number }

export function progressByStep(progress: StudyPathProgressDto | undefined): Map<number, StepProgress> | undefined {
  if (!progress) return undefined
  const map = new Map<number, StepProgress>()
  for (const item of progress.steps ?? []) {
    if (item.stepId != null && item.state) map.set(item.stepId, { state: item.state, bestScore: item.bestScore })
  }
  return map
}

// Un paso cuenta para el progreso si no es opcional y tiene seguimiento (las herramientas no lo tienen).
export function countsForProgress(step: StudyPathStepDto): boolean {
  return !step.optional && step.kind !== "TOOL"
}

// `none` = sin seguimiento (herramienta) o sin sesión; `todo` = con sesión y sin actividad.
export function stepState(step: StudyPathStepDto, progress: ReadonlyMap<number, StepProgress> | undefined): StepState {
  if (!progress || step.kind === "TOOL") return "none"
  const mine = progress.get(step.id)
  if (!mine) return "todo"
  return mine.state === "DONE" ? "done" : "started"
}

export function minScoreOf(step: StudyPathStepDto): number {
  return step.minScore ?? DEFAULT_MIN_SCORE
}

// Total de pasos que cuentan y de temas con ruta, para quien no tiene sesión («11 pasos en 3 temas»).
export function pathTotals(path: StudyPathDto | undefined): { steps: number; units: number } {
  const units = (path?.units ?? []).filter((unit) => (unit.steps ?? []).length > 0)
  const all = [...units.flatMap((unit) => unit.steps ?? []), ...(path?.closing ?? [])]
  return { steps: all.filter(countsForProgress).length, units: units.length }
}

export function hasPath(path: StudyPathDto | undefined): boolean {
  return (path?.units ?? []).some((unit) => (unit.steps ?? []).length > 0) || (path?.closing ?? []).length > 0
}

// El paso que el back da por siguiente, con el tema donde está (null = cierre).
export function findNextStep(path: StudyPathDto | undefined, progress: StudyPathProgressDto | undefined): { step: StudyPathStepDto; unitId: number | null } | undefined {
  const next = progress?.next
  if (!path || !next) return undefined
  for (const unit of path.units ?? []) {
    const step = (unit.steps ?? []).find((candidate) => candidate.id === next.stepId)
    if (step) return { step, unitId: unit.subjectUnitId ?? null }
  }
  const step = (path.closing ?? []).find((candidate) => candidate.id === next.stepId)
  return step ? { step, unitId: null } : undefined
}

// «Sigue tu ruta» (Inicio y «Mis asignaturas»): resumen de cada asignatura con ruta, listo para pintar.
export type RouteSummary = { subjectId: number; done: number; total: number; complete: boolean; href: string }

// Enlace al paso siguiente sin conocer el contenido: abre el tema donde está (o baja al cierre de la asignatura).
export function routeHref(subjectId: number, next: StudyPathSummaryDto["next"]): string {
  if (!next) return `/asignaturas/${subjectId}`
  return next.subjectUnitId != null ? `/asignaturas/${subjectId}?unit=${next.subjectUnitId}#ruta-${next.subjectUnitId}` : `/asignaturas/${subjectId}#cierre-ruta`
}

export function summarizeRoutes(summaries: StudyPathSummaryDto[] | undefined): Map<number, RouteSummary> {
  const map = new Map<number, RouteSummary>()
  for (const summary of summaries ?? []) {
    const total = summary.total ?? 0
    if (summary.subjectId == null || total <= 0) continue
    const done = Math.min(summary.done ?? 0, total)
    map.set(summary.subjectId, { subjectId: summary.subjectId, done, total, complete: done >= total || !summary.next, href: routeHref(summary.subjectId, summary.next) })
  }
  return map
}

// Rutas por terminar para Inicio: empezadas primero (la más avanzada delante), luego las sin empezar.
export function routesInProgress(routes: Iterable<RouteSummary>, limit = 3): RouteSummary[] {
  return [...routes]
    .filter((route) => !route.complete)
    .sort((a, b) => Number(b.done > 0) - Number(a.done > 0) || b.done / b.total - a.done / a.total || a.subjectId - b.subjectId)
    .slice(0, limit)
}

// Lo que queda fuera de la ruta de un tema («Más material del tema»): su contenido sin los pasos.
export function splitMaterial<P extends { id: number }, Q extends { id?: number }, C extends { id?: number } = never>(
  pdfs: P[],
  quizzes: Q[],
  steps: StudyPathStepDto[],
  cheatsheets: C[] = [],
): { pdfs: P[]; quizzes: Q[]; cheatsheets: C[] } {
  const pdfIds = new Set(steps.filter((s) => s.kind === "PDF").map((s) => s.pdfId))
  const quizIds = new Set(steps.filter((s) => s.kind === "QUIZ").map((s) => s.quizId))
  const cheatsheetIds = new Set(steps.filter((s) => s.kind === "CHEATSHEET").map((s) => s.cheatSheetId))
  return {
    pdfs: pdfs.filter((pdf) => !pdfIds.has(pdf.id)),
    quizzes: quizzes.filter((quiz) => quiz.id == null || !quizIds.has(quiz.id)),
    cheatsheets: cheatsheets.filter((cheatsheet) => cheatsheet.id == null || !cheatsheetIds.has(cheatsheet.id)),
  }
}

// Paso en edición: lo que el admin teclea (la nota mínima y la nota como texto).
export type DraftStep = {
  kind: StepKind
  pdfId?: number | null
  quizId?: number | null
  toolSlug?: string | null
  cheatSheetId?: number | null
  // Solo en SIMULATION: preguntas (10–50) y minutos (null = sin límite).
  questionCount?: number | null
  timeLimitMinutes?: number | null
  note: string
  optional: boolean
  // Solo en QUIZ y SIMULATION.
  minScore: number
}

// Un simulacro nuevo en el cierre: los valores por defecto del propio simulacro (#390).
export function newSimulationDraft(): DraftStep {
  return {
    kind: "SIMULATION",
    questionCount: SIMULATION_DEFAULT_QUESTIONS,
    timeLimitMinutes: suggestedMinutes(SIMULATION_DEFAULT_QUESTIONS),
    note: "",
    optional: false,
    minScore: DEFAULT_MIN_SCORE,
  }
}

export function draftFromStep(step: StudyPathStepDto): DraftStep {
  return {
    kind: step.kind,
    pdfId: step.pdfId ?? null,
    quizId: step.quizId ?? null,
    toolSlug: step.toolSlug ?? null,
    cheatSheetId: step.cheatSheetId ?? null,
    questionCount: step.questionCount ?? null,
    timeLimitMinutes: step.timeLimitMinutes ?? null,
    note: step.note ?? "",
    optional: step.optional,
    minScore: minScoreOf(step),
  }
}

const DIFFICULTY_RANK = { EASY: 0, MEDIUM: 1, HARD: 2 }

// «Proponer orden»: apuntes del tema, las chuletas (primero las del tema, luego las de «General») y los tests por
// dificultad (a igual dificultad, el orden del catálogo). No guarda nada: rellena el editor. Las chuletas ocultas
// no se proponen (el admin puede añadirlas a mano), y tampoco el simulacro, que es del cierre.
export function proposeOrder(
  unit: { pdfs: PdfInfo[]; quizzes: QuizDto[]; cheatsheets?: CheatsheetInfo[] },
  general: { pdfs: PdfInfo[]; cheatsheets?: CheatsheetInfo[] },
  limit = MAX_UNIT_STEPS,
): DraftStep[] {
  // Antes de #379 las chuletas eran PDFs con «chuleta» en el título: se siguen reconociendo.
  const cheatsheetPdfs = general.pdfs.filter((pdf) => /chuleta|formulario/i.test(`${pdf.title} ${pdf.description ?? ""}`))
  const cheatsheets = [...(unit.cheatsheets ?? []), ...(general.cheatsheets ?? [])].filter((cheatsheet) => cheatsheet.visible !== false)
  const quizzes = unit.quizzes
    .filter((quiz) => quiz.id != null)
    .map((quiz, index) => ({ quiz, index }))
    .sort((a, b) => (DIFFICULTY_RANK[a.quiz.difficulty ?? "EASY"] ?? 0) - (DIFFICULTY_RANK[b.quiz.difficulty ?? "EASY"] ?? 0) || a.index - b.index)
    .map(({ quiz }) => quiz)
  const base = { note: "", optional: false, minScore: DEFAULT_MIN_SCORE }
  const drafts: DraftStep[] = [
    ...unit.pdfs.map((pdf): DraftStep => ({ ...base, kind: "PDF", pdfId: pdf.id })),
    ...cheatsheets.map((cheatsheet): DraftStep => ({ ...base, kind: "CHEATSHEET", cheatSheetId: cheatsheet.id })),
    ...cheatsheetPdfs.map((pdf): DraftStep => ({ ...base, kind: "PDF", pdfId: pdf.id })),
    ...quizzes.map((quiz): DraftStep => ({ ...base, kind: "QUIZ", quizId: quiz.id })),
  ]
  return drafts.slice(0, limit)
}

// ¿Esta chuleta puede ser paso de un tema (`unitId`) o del cierre (null)? El back (#198) pide que sea de ese mismo
// tema o no tenga tema, y en el cierre solo las que no tienen tema.
export function cheatsheetFitsTarget(cheatsheet: Pick<CheatsheetInfo, "subjectUnitId">, unitId: number | null): boolean {
  const own = cheatsheet.subjectUnitId ?? null
  return own === null || own === unitId
}

// Primer problema de una ruta en edición (las reglas del back, para avisar antes de enviar), o null.
export function validateDrafts(drafts: DraftStep[], limit: number, closing = false): string | null {
  if (drafts.length > limit) return `Como máximo ${limit} pasos.`
  const seen = new Set<string>()
  for (const [index, draft] of drafts.entries()) {
    const key = stepKey(draft)
    if (seen.has(key)) return `El paso ${index + 1} está repetido: el mismo contenido no puede salir dos veces.`
    seen.add(key)
    if ([...draft.note.trim()].length > MAX_NOTE_LENGTH) return `La nota del paso ${index + 1} pasa de ${MAX_NOTE_LENGTH} caracteres.`
    if ((draft.kind === "QUIZ" || draft.kind === "SIMULATION") && !(draft.minScore >= 0 && draft.minScore <= 10 && Number.isInteger(draft.minScore * 2))) {
      return `La nota mínima del paso ${index + 1} va de 0 a 10 en pasos de 0,5.`
    }
    if (draft.kind === "SIMULATION") {
      if (!closing) return `El simulacro solo puede ir en el cierre de la asignatura (paso ${index + 1}).`
      const count = draft.questionCount
      if (count == null || !Number.isInteger(count) || count < SIMULATION_MIN_QUESTIONS || count > SIMULATION_MAX_QUESTIONS) {
        return `Las preguntas del simulacro (paso ${index + 1}) van de ${SIMULATION_MIN_QUESTIONS} a ${SIMULATION_MAX_QUESTIONS}.`
      }
      const minutes = draft.timeLimitMinutes
      if (minutes != null && (!Number.isInteger(minutes) || minutes < SIMULATION_MIN_MINUTES || minutes > SIMULATION_MAX_MINUTES)) {
        return `El tiempo del simulacro (paso ${index + 1}) va de ${SIMULATION_MIN_MINUTES} a ${SIMULATION_MAX_MINUTES} minutos.`
      }
    }
  }
  return null
}

// Lo que se envía al back: la nota vacía como null y `minScore` solo en tests y simulacros; cada tipo manda solo lo suyo.
export function toSavePayload(drafts: DraftStep[]): SaveStudyPathStepDto[] {
  return drafts.map((draft) => {
    const note = draft.note.trim()
    return {
      kind: draft.kind,
      pdfId: draft.kind === "PDF" ? draft.pdfId : null,
      quizId: draft.kind === "QUIZ" ? draft.quizId : null,
      toolSlug: draft.kind === "TOOL" ? draft.toolSlug : null,
      cheatSheetId: draft.kind === "CHEATSHEET" ? draft.cheatSheetId : null,
      questionCount: draft.kind === "SIMULATION" ? draft.questionCount : null,
      timeLimitMinutes: draft.kind === "SIMULATION" ? (draft.timeLimitMinutes ?? null) : null,
      note: note || null,
      optional: draft.optional,
      minScore: draft.kind === "QUIZ" || draft.kind === "SIMULATION" ? draft.minScore : null,
    }
  })
}
