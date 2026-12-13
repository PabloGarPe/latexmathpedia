import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import type { QuizDto } from "./api/quizzes.ts"
import { doneBySubject, filterQuizzes, groupBySubject, quizContext, sortRecent } from "./quiz-catalog.ts"

const quiz = (id: number, name: string, subject: [number, string], unit?: [number, string, number], publishedAt?: string): QuizDto => ({
  id,
  name,
  subject: { id: subject[0], name: subject[1] },
  subjectUnit: unit ? { id: unit[0], name: unit[1], position: unit[2] } : undefined,
  publishedAt,
}) as QuizDto

const QUIZZES = [
  quiz(1, "Patrones creacionales", [3, "Diseño del Software"], [31, "Tema 3", 3], "2026-03-01T10:00:00Z"),
  quiz(2, "Introducción", [3, "Diseño del Software"], [30, "Tema 1", 1], "2026-05-01T10:00:00Z"),
  quiz(3, "Repaso general", [3, "Diseño del Software"], undefined, "2026-01-01T10:00:00Z"),
  quiz(4, "Series de Fourier", [1, "Análisis III"], [10, "Tema 2", 2]),
  quiz(5, "Matrices", [9, "Álgebra"], [90, "Determinantes", 1], "2026-04-01T10:00:00Z"),
]
const ALL = { query: "", subjectIds: null, progress: "all" as const }

suite("filterQuizzes", () => {
  test("sin filtros devuelve todo", () => {
    assert.equal(filterQuizzes(QUIZZES, ALL).length, 5)
  })
  test("busca sin tildes ni mayúsculas en test, asignatura y tema", () => {
    assert.deepEqual(filterQuizzes(QUIZZES, { ...ALL, query: "diseno" }).map((q) => q.id), [1, 2, 3])
    assert.deepEqual(filterQuizzes(QUIZZES, { ...ALL, query: "DETERMINANTES" }).map((q) => q.id), [5])
    assert.deepEqual(filterQuizzes(QUIZZES, { ...ALL, query: "algebra" }).map((q) => q.id), [5])
  })
  test("varias palabras deben aparecer todas, en cualquiera de los tres campos", () => {
    assert.deepEqual(filterQuizzes(QUIZZES, { ...ALL, query: "diseño tema 3" }).map((q) => q.id), [1])
    assert.deepEqual(filterQuizzes(QUIZZES, { ...ALL, query: "fourier zzz" }), [])
  })
  test("asignaturas, y el estado solo si hay sesión", () => {
    const status = new Map([[1, { count: 2 }], [4, { count: 1 }]])
    assert.deepEqual(filterQuizzes(QUIZZES, { ...ALL, subjectIds: new Set([3]) }).map((q) => q.id), [1, 2, 3])
    assert.deepEqual(filterQuizzes(QUIZZES, { ...ALL, status, progress: "done" }).map((q) => q.id), [1, 4])
    assert.deepEqual(filterQuizzes(QUIZZES, { ...ALL, status, progress: "todo", subjectIds: new Set([3]) }).map((q) => q.id), [2, 3])
    assert.equal(filterQuizzes(QUIZZES, { ...ALL, progress: "done" }).length, 5)
  })
})

suite("groupBySubject", () => {
  const groups = groupBySubject(QUIZZES)
  test("asignaturas por nombre en español", () => {
    assert.deepEqual(groups.map((g) => g.name), ["Álgebra", "Análisis III", "Diseño del Software"])
  })
  test("«General» primero y después los temas por posición", () => {
    const design = groups.find((g) => g.id === 3)!
    assert.deepEqual(design.units.map((u) => u.name), ["General", "Tema 1", "Tema 3"])
    assert.equal(design.total, 3)
  })
  test("un test sin asignatura va al final", () => {
    const orphan = { id: 6, name: "Suelto" } as QuizDto
    assert.equal(groupBySubject([orphan, ...QUIZZES]).at(-1)!.name, "Sin asignatura")
  })
})

suite("sortRecent, doneBySubject y quizContext", () => {
  test("del más nuevo al más viejo, sin fecha al final", () => {
    assert.deepEqual(sortRecent(QUIZZES).map((q) => q.id), [2, 5, 1, 3, 4])
  })
  test("N de M por asignatura sobre el catálogo entero", () => {
    const progress = doneBySubject(QUIZZES, new Map([[1, { count: 1 }], [2, { count: 3 }], [4, { count: 0 }]]))
    assert.deepEqual(progress.get(3), { done: 2, total: 3 })
    assert.deepEqual(progress.get(1), { done: 0, total: 1 })
  })
  test("asignatura · tema", () => {
    assert.equal(quizContext(QUIZZES[0]), "Diseño del Software · Tema 3")
    assert.equal(quizContext(QUIZZES[2]), "Diseño del Software")
  })
})
