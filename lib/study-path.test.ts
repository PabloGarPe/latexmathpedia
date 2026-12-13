import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import type { QuizDto } from "./api/quizzes.ts"
import type { StudyPathDto, StudyPathProgressDto, StudyPathStepDto } from "./api/study-path.ts"
import {
  findNextStep,
  hasPath,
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
const catalog: PathCatalog = {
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
})

suite("proposeOrder y guardado", () => {
  const proposal = proposeOrder({ pdfs: [PDFS[0]], quizzes: QUIZZES }, { pdfs: [PDFS[1]] })
  test("apuntes, chuleta y tests por dificultad", () => {
    assert.deepEqual(proposal.map((d) => (d.kind === "PDF" ? `p${d.pdfId}` : `q${d.quizId}`)), ["p1", "p2", "q10", "q13", "q14", "q12", "q11"])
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
  test("payload: nota vacía a null y minScore solo en tests", () => {
    const drafts: DraftStep[] = [{ ...proposal[0], note: "  " }, { ...proposal[2], note: " hola ", optional: true, minScore: 6.5 }]
    assert.deepEqual(toSavePayload(drafts), [
      { kind: "PDF", pdfId: 1, quizId: null, toolSlug: null, note: null, optional: false, minScore: null },
      { kind: "QUIZ", pdfId: null, quizId: 10, toolSlug: null, note: "hola", optional: true, minScore: 6.5 },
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
