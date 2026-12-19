import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import type { QuizDto } from "./api/quizzes.ts"
import type { StudyPathDto, StudyPathProgressDto, StudyPathStepDto } from "./api/study-path.ts"
import {
  cheatsheetFitsTarget,
  countsForProgress,
  findNextStep,
  hasPath,
  newSimulationDraft,
  pathTotals,
  progressByStep,
  proposeOrder,
  routeHref,
  routesInProgress,
  resolveSteps,
  splitMaterial,
  summarizeRoutes,
  stepState,
  toSavePayload,
  validateDrafts,
  type CheatsheetInfo,
  type DraftStep,
  type PathCatalog,
} from "./study-path.ts"

const step = (id: number, kind: StudyPathStepDto["kind"], rest: Partial<StudyPathStepDto> = {}): StudyPathStepDto => ({ id, kind, optional: false, ...rest }) as StudyPathStepDto
const quiz = (id: number, name: string, difficulty: QuizDto["difficulty"], unitId?: number, visible = true): QuizDto =>
  ({ id, name, difficulty, visible, subject: { id: 3 }, subjectUnit: unitId ? { id: unitId, name: `Tema ${unitId}` } : undefined }) as QuizDto

const QUIZZES = [quiz(10, "Fácil A", "EASY", 1), quiz(11, "Difícil", "HARD", 1), quiz(12, "Media", "MEDIUM", 1), quiz(13, "Fácil B", "EASY", 1), quiz(14, "Oculto", "EASY", 1, false)]
const PDFS = [
  { id: 1, title: "Teoría", subjectUnitId: 1 },
  { id: 2, title: "Chuleta de patrones", subjectUnitId: null },
]
const CHEATSHEETS: CheatsheetInfo[] = [
  { id: 50, title: "Fórmulas del tema", subjectUnitId: 1, visible: true, accessLevel: "REGISTERED" },
  { id: 51, title: "Resumen general", subjectUnitId: null, visible: true, accessLevel: "PUBLIC" },
  { id: 52, title: "Borrador", subjectUnitId: 1, visible: false, accessLevel: "REGISTERED" },
]
const catalog: PathCatalog = {
  subjectId: 3,
  cheatsheet: (id) => CHEATSHEETS.find((c) => c.id === id),
  pdf: (id) => PDFS.find((p) => p.id === id),
  quiz: (id) => QUIZZES.find((q) => q.id === id && q.visible !== false),
  tool: (slug) => (slug === "raices" ? { slug, title: "Raíces" } : undefined),
  unitName: (id) => (id == null ? "General" : `Tema ${id}`),
}

suite("resolveSteps", () => {
  const steps = [step(1, "PDF", { pdfId: 1 }), step(2, "PDF", { pdfId: 2 }), step(3, "QUIZ", { quizId: 10 }), step(4, "QUIZ", { quizId: 14 }), step(5, "TOOL", { toolSlug: "raices" }), step(6, "TOOL", { toolSlug: "borrada" }), step(7, "PDF", { pdfId: 99 })]
  const resolved = resolveSteps(steps, catalog, 1)
  test("descarta lo que ya no está en el catálogo", () => {
    assert.deepEqual(resolved.map((r) => r.step.id), [1, 2, 3, 5])
  })
  test("enlaces y título", () => {
    assert.equal(resolved[0].href, "/apuntes/1")
    assert.equal(resolved[2].href, "/cuestionarios/10")
    assert.equal(resolved[3].href, "/herramientas/raices")
  })
  test("chuletas y simulacro (#459, #460)", () => {
    const extra = resolveSteps(
      [step(20, "CHEATSHEET", { cheatSheetId: 50 }), step(21, "CHEATSHEET", { cheatSheetId: 51 }), step(22, "CHEATSHEET", { cheatSheetId: 52 }), step(23, "CHEATSHEET", { cheatSheetId: 99 }), step(24, "SIMULATION", { questionCount: 30, timeLimitMinutes: 90 })],
      catalog,
      1,
    )
    assert.deepEqual(extra.map((r) => r.step.id), [20, 21, 22, 24])
    assert.equal(extra[0].href, "/chuletas/50")
    assert.equal(extra[0].fromUnit, undefined)
    assert.equal(extra[1].fromUnit, "General")
    assert.equal(extra[1].accessLevel, "PUBLIC")
    assert.equal(extra[2].hidden, true)
    assert.equal(extra[3].href, "/asignaturas/3/simulacro?preguntas=30&minutos=90")
    assert.equal(extra[3].detail, "30 preguntas · 1 h 30 min")
    const noLimit = resolveSteps([step(25, "SIMULATION", { questionCount: 10 })], catalog, null)[0]
    assert.equal(noLimit.href, "/asignaturas/3/simulacro?preguntas=10")
    assert.equal(noLimit.detail, "10 preguntas · sin límite de tiempo")
  })
  test("contenido de otro tema lleva su procedencia", () => {
    assert.equal(resolved[0].fromUnit, undefined)
    assert.equal(resolved[1].fromUnit, "General")
    assert.equal(resolveSteps(steps, catalog, null)[1].fromUnit, undefined)
  })
})

suite("progreso", () => {
  const path: StudyPathDto = {
    subjectId: 3,
    units: [{ subjectUnitId: 1, steps: [step(1, "PDF", { pdfId: 1 }), step(2, "QUIZ", { quizId: 10 }), step(3, "QUIZ", { quizId: 11, optional: true }), step(4, "TOOL", { toolSlug: "raices" })] }, { subjectUnitId: 2, steps: [] }],
    closing: [step(5, "QUIZ", { quizId: 12 })],
  }
  const progress = { done: 1, total: 3, next: { stepId: 2, subjectUnitId: 1 }, steps: [{ stepId: 1, state: "DONE" }, { stepId: 2, state: "STARTED", bestScore: 4 }] } as StudyPathProgressDto
  const map = progressByStep(progress)
  test("estado de cada paso", () => {
    assert.equal(stepState(path.units![0].steps![0], map), "done")
    assert.equal(stepState(path.units![0].steps![1], map), "started")
    assert.equal(stepState(path.units![0].steps![2], map), "todo")
    assert.equal(stepState(path.units![0].steps![3], map), "none")
    assert.equal(stepState(path.units![0].steps![0], undefined), "none")
  })
  test("las chuletas y el simulacro cuentan para el progreso; las herramientas no", () => {
    assert.equal(countsForProgress(step(1, "CHEATSHEET", { cheatSheetId: 50 })), true)
    assert.equal(countsForProgress(step(2, "SIMULATION", { questionCount: 20 })), true)
    assert.equal(countsForProgress(step(3, "CHEATSHEET", { cheatSheetId: 50, optional: true })), false)
    assert.equal(countsForProgress(step(4, "TOOL", { toolSlug: "raices" })), false)
    const mine = progressByStep({ steps: [{ stepId: 1, state: "DONE" }, { stepId: 2, state: "STARTED", bestScore: 3.5 }] } as StudyPathProgressDto)
    assert.equal(stepState(step(1, "CHEATSHEET", { cheatSheetId: 50 }), mine), "done")
    assert.equal(stepState(step(2, "SIMULATION", { questionCount: 20 }), mine), "started")
    assert.equal(stepState(step(5, "SIMULATION", { questionCount: 20 }), mine), "todo")
  })
  test("totales sin sesión: no cuentan opcionales ni herramientas ni temas vacíos", () => {
    assert.deepEqual(pathTotals(path), { steps: 3, units: 1 })
    assert.equal(hasPath(path), true)
    assert.equal(hasPath({ subjectId: 3, units: [{ subjectUnitId: 1, steps: [] }], closing: [] }), false)
  })
  test("siguiente paso, en un tema y en el cierre", () => {
    assert.deepEqual(findNextStep(path, progress), { step: path.units![0].steps![1], unitId: 1 })
    const closing = findNextStep(path, { ...progress, next: { stepId: 5, subjectUnitId: null } })
    assert.equal(closing?.unitId, null)
    assert.equal(findNextStep(path, { ...progress, next: undefined }), undefined)
  })
})

suite("splitMaterial", () => {
  test("quita de «Más material» lo que ya está en la ruta", () => {
    const rest = splitMaterial(PDFS, QUIZZES, [step(1, "PDF", { pdfId: 1 }), step(2, "QUIZ", { quizId: 12 })])
    assert.deepEqual(rest.pdfs.map((p) => p.id), [2])
    assert.deepEqual(rest.quizzes.map((q) => q.id), [10, 11, 13, 14])
  })
  test("tampoco repite las chuletas que ya son paso", () => {
    const rest = splitMaterial(PDFS, QUIZZES, [step(1, "CHEATSHEET", { cheatSheetId: 50 })], CHEATSHEETS)
    assert.deepEqual(rest.cheatsheets.map((c) => c.id), [51, 52])
    assert.deepEqual(splitMaterial(PDFS, QUIZZES, []).cheatsheets, [])
  })
})

suite("proposeOrder y guardado", () => {
  const proposal = proposeOrder({ pdfs: [PDFS[0]], quizzes: QUIZZES }, { pdfs: [PDFS[1]] })
  test("apuntes, chuleta y tests por dificultad", () => {
    assert.deepEqual(proposal.map((d) => (d.kind === "PDF" ? `p${d.pdfId}` : `q${d.quizId}`)), ["p1", "p2", "q10", "q13", "q14", "q12", "q11"])
  })
  test("las chuletas del tema y luego las de General, después de los apuntes; sin las ocultas", () => {
    const withCheatsheets = proposeOrder({ pdfs: [PDFS[0]], quizzes: [QUIZZES[0]], cheatsheets: [CHEATSHEETS[0], CHEATSHEETS[2]] }, { pdfs: [], cheatsheets: [CHEATSHEETS[1]] })
    assert.deepEqual(withCheatsheets.map((d) => (d.kind === "PDF" ? `p${d.pdfId}` : d.kind === "CHEATSHEET" ? `c${d.cheatSheetId}` : `q${d.quizId}`)), ["p1", "c50", "c51", "q10"])
  })
  test("respeta el límite", () => {
    assert.equal(proposeOrder({ pdfs: [PDFS[0]], quizzes: QUIZZES }, { pdfs: [] }, 3).length, 3)
  })
  test("validación", () => {
    assert.equal(validateDrafts(proposal, 30), null)
    assert.match(validateDrafts(proposal, 3)!, /máximo 3/)
    assert.match(validateDrafts([proposal[0], proposal[0]], 30)!, /repetido/)
    assert.match(validateDrafts([{ ...proposal[2], minScore: 5.3 }], 30)!, /0,5/)
    assert.match(validateDrafts([{ ...proposal[0], note: "x".repeat(141) }], 30)!, /140/)
  })
  test("validación del simulacro: solo en el cierre, 10–50 preguntas, 1–180 minutos, nota de 0,5 en 0,5", () => {
    const sim = newSimulationDraft()
    assert.equal(validateDrafts([sim], 15, true), null)
    assert.equal(validateDrafts([{ ...sim, timeLimitMinutes: null }], 15, true), null)
    assert.match(validateDrafts([sim], 30)!, /solo puede ir en el cierre/)
    assert.match(validateDrafts([{ ...sim, questionCount: 9 }], 15, true)!, /10 a 50/)
    assert.match(validateDrafts([{ ...sim, questionCount: 20.5 }], 15, true)!, /10 a 50/)
    assert.match(validateDrafts([{ ...sim, questionCount: null }], 15, true)!, /10 a 50/)
    assert.match(validateDrafts([{ ...sim, timeLimitMinutes: 181 }], 15, true)!, /1 a 180/)
    assert.match(validateDrafts([{ ...sim, timeLimitMinutes: 0 }], 15, true)!, /1 a 180/)
    assert.match(validateDrafts([{ ...sim, minScore: 5.2 }], 15, true)!, /0,5/)
    assert.match(validateDrafts([sim, sim], 15, true)!, /repetido/)
  })
  test("una chuleta cabe en el tema donde está o sin tema; en el cierre, solo sin tema", () => {
    assert.equal(cheatsheetFitsTarget({ subjectUnitId: 1 }, 1), true)
    assert.equal(cheatsheetFitsTarget({ subjectUnitId: null }, 1), true)
    assert.equal(cheatsheetFitsTarget({ subjectUnitId: 2 }, 1), false)
    assert.equal(cheatsheetFitsTarget({}, null), true)
    assert.equal(cheatsheetFitsTarget({ subjectUnitId: 1 }, null), false)
  })
  test("payload: nota vacía a null y minScore solo en tests", () => {
    const drafts: DraftStep[] = [{ ...proposal[0], note: "  " }, { ...proposal[2], note: " hola ", optional: true, minScore: 6.5 }]
    assert.deepEqual(toSavePayload(drafts), [
      { kind: "PDF", pdfId: 1, quizId: null, toolSlug: null, cheatSheetId: null, questionCount: null, timeLimitMinutes: null, note: null, optional: false, minScore: null },
      { kind: "QUIZ", pdfId: null, quizId: 10, toolSlug: null, cheatSheetId: null, questionCount: null, timeLimitMinutes: null, note: "hola", optional: true, minScore: 6.5 },
    ])
  })
  test("payload de chuleta y de simulacro: cada tipo manda solo lo suyo", () => {
    const cheatsheet: DraftStep = { kind: "CHEATSHEET", cheatSheetId: 50, pdfId: 7, note: "", optional: false, minScore: 8 }
    const sim: DraftStep = { ...newSimulationDraft(), questionCount: 30, timeLimitMinutes: null, minScore: 6, quizId: 4 }
    assert.deepEqual(toSavePayload([cheatsheet, sim]), [
      { kind: "CHEATSHEET", pdfId: null, quizId: null, toolSlug: null, cheatSheetId: 50, questionCount: null, timeLimitMinutes: null, note: null, optional: false, minScore: null },
      { kind: "SIMULATION", pdfId: null, quizId: null, toolSlug: null, cheatSheetId: null, questionCount: 30, timeLimitMinutes: null, note: null, optional: false, minScore: 6 },
    ])
  })
})

suite("sigue tu ruta", () => {
  test("routeHref abre el tema del paso siguiente o el cierre", () => {
    assert.equal(routeHref(3, { stepId: 1, subjectUnitId: 142 }), "/asignaturas/3?unit=142#ruta-142")
    assert.equal(routeHref(3, { stepId: 1, subjectUnitId: null }), "/asignaturas/3#cierre-ruta")
    assert.equal(routeHref(3, null), "/asignaturas/3")
  })

  test("summarizeRoutes descarta las asignaturas sin pasos y acota lo hecho", () => {
    const map = summarizeRoutes([
      { subjectId: 3, done: 2, total: 6, next: { stepId: 9, subjectUnitId: 142 } },
      { subjectId: 4, done: 0, total: 0, next: null },
      { subjectId: 5, done: 7, total: 6, next: null },
    ])
    assert.deepEqual([...map.keys()], [3, 5])
    assert.equal(map.get(3)?.complete, false)
    assert.deepEqual([map.get(5)?.done, map.get(5)?.complete], [6, true])
    assert.equal(summarizeRoutes(undefined).size, 0)
  })

  test("routesInProgress deja fuera las terminadas y pone delante las empezadas, la más avanzada primero", () => {
    const route = (subjectId: number, done: number, total: number) => ({ subjectId, done, total, complete: done >= total, href: "" })
    const result = routesInProgress([route(1, 0, 5), route(2, 1, 10), route(3, 5, 5), route(4, 4, 5), route(5, 0, 2)], 3)
    assert.deepEqual(result.map((r) => r.subjectId), [4, 2, 1])
  })
})
