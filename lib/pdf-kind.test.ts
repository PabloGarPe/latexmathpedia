import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  countWithSolutions,
  examMeta,
  formatAcademicYear,
  groupExams,
  isAcademicYear,
  isPdfKind,
  kindOf,
  onlyKind,
} from "./pdf-kind.ts"

describe("kindOf y onlyKind", () => {
  it("un PDF sin tipo (back anterior) es un apunte", () => {
    assert.equal(kindOf({}), "NOTES")
    assert.equal(kindOf({ kind: null }), "NOTES")
    assert.equal(kindOf({ kind: "EXAM" }), "EXAM")
  })

  it("filtra por tipo y, sin tipo en la respuesta, no cuela apuntes como exámenes", () => {
    const pdfs = [{ id: 1 }, { id: 2, kind: "NOTES" as const }, { id: 3, kind: "EXERCISES" as const }, { id: 4, kind: "EXAM" as const }]
    assert.deepEqual(onlyKind(pdfs, "NOTES").map((p) => p.id), [1, 2])
    assert.deepEqual(onlyKind(pdfs, "EXERCISES").map((p) => p.id), [3])
    assert.deepEqual(onlyKind(pdfs, "EXAM").map((p) => p.id), [4])
    // Un back que ignora `?kind=EXAM` devuelve el catálogo sin tipo: no hay ningún examen.
    assert.deepEqual(onlyKind<{ id: number; kind?: undefined }>([{ id: 1 }, { id: 2 }], "EXAM"), [])
  })

  it("reconoce los valores válidos", () => {
    assert.equal(isPdfKind("EXAM"), true)
    assert.equal(isPdfKind("exam"), false)
    assert.equal(isPdfKind(undefined), false)
  })
})

describe("curso académico", () => {
  it("exige AAAA-AAAA con años consecutivos", () => {
    assert.equal(isAcademicYear("2024-2025"), true)
    assert.equal(isAcademicYear("2024-2026"), false)
    assert.equal(isAcademicYear("2025-2024"), false)
    assert.equal(isAcademicYear("24-25"), false)
    assert.equal(isAcademicYear(""), false)
    assert.equal(isAcademicYear("2024-2025 "), false)
  })

  it("se escribe «Curso 2024-2025»", () => {
    assert.equal(formatAcademicYear("2024-2025"), "Curso 2024-2025")
  })
})

describe("groupExams", () => {
  const exams = [
    { name: "Parcial 2", academicYear: "2023-2024", examSession: "Ordinaria de enero", hasSolutions: true },
    { name: "Final", academicYear: "2024-2025", examSession: "Ordinaria de junio" },
    { name: "Parcial 1", academicYear: "2023-2024", examSession: "Ordinaria de enero" },
    { name: "Final", academicYear: "2024-2025", examSession: "Extraordinaria de julio", hasSolutions: true },
    { name: "Sin datos" },
    { name: "Sin convocatoria", academicYear: "2024-2025" },
    { name: "Antiguo", academicYear: "2019-2020", examSession: "  " },
  ]

  it("ordena los cursos del más reciente al más antiguo y deja «sin curso» al final", () => {
    assert.deepEqual(groupExams(exams).map((group) => group.year), ["2024-2025", "2023-2024", "2019-2020", null])
  })

  it("dentro de un curso, sin convocatoria primero y el resto por orden alfabético", () => {
    const [first] = groupExams(exams)
    assert.deepEqual(first.sessions.map((s) => s.session), [null, "Extraordinaria de julio", "Ordinaria de junio"])
    // Una convocatoria en blanco cuenta como ninguna.
    const old = groupExams(exams).find((group) => group.year === "2019-2020")
    assert.deepEqual(old?.sessions.map((s) => s.session), [null])
  })

  it("ordena por título dentro de cada convocatoria, con números naturales", () => {
    const group = groupExams(exams).find((g) => g.year === "2023-2024")
    assert.deepEqual(group?.sessions[0].exams.map((e) => e.name), ["Parcial 1", "Parcial 2"])
    const many = groupExams([{ name: "Parcial 10" }, { name: "Parcial 2" }, { name: "Parcial 1" }])
    assert.deepEqual(many[0].sessions[0].exams.map((e) => e.name), ["Parcial 1", "Parcial 2", "Parcial 10"])
  })

  it("no pierde ni repite ningún examen", () => {
    const total = groupExams(exams).flatMap((g) => g.sessions.flatMap((s) => s.exams))
    assert.equal(total.length, exams.length)
  })

  it("sin exámenes no hay grupos", () => {
    assert.deepEqual(groupExams([]), [])
  })
})

describe("examMeta y countWithSolutions", () => {
  it("compone la línea con convocatoria y solución", () => {
    assert.equal(examMeta({ examSession: "Ordinaria de enero", hasSolutions: true }), "Ordinaria de enero · Con solución")
    assert.equal(examMeta({ hasSolutions: true }), "Con solución")
    assert.equal(examMeta({ hasSolutions: false }), "")
    assert.equal(examMeta({ academicYear: "2024-2025", examSession: "Julio" }, { year: true }), "Curso 2024-2025 · Julio")
    assert.equal(examMeta({ academicYear: "2024-2025" }), "")
  })

  it("cuenta los que llevan solución", () => {
    assert.equal(countWithSolutions([{ hasSolutions: true }, { hasSolutions: false }, {}, { hasSolutions: true }]), 2)
  })
})
