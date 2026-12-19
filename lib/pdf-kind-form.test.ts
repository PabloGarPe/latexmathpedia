import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { examCreatePayload, examIssues, examUpdatePayload } from "./pdf-kind-form.ts"

const empty = { academicYear: "", examSession: "", hasSolutions: false }
const full = { academicYear: " 2024-2025 ", examSession: " Ordinaria de enero ", hasSolutions: true }

describe("payload de alta", () => {
  it("con otro tipo no manda datos de examen (el back da 400)", () => {
    assert.deepEqual(examCreatePayload("NOTES", full), { kind: "NOTES" })
    assert.deepEqual(examCreatePayload("EXERCISES", full), { kind: "EXERCISES" })
  })

  it("en un examen manda lo rellenado y omite lo vacío", () => {
    assert.deepEqual(examCreatePayload("EXAM", full), {
      kind: "EXAM",
      academicYear: "2024-2025",
      examSession: "Ordinaria de enero",
      hasSolutions: true,
    })
    assert.deepEqual(examCreatePayload("EXAM", empty), { kind: "EXAM", academicYear: undefined, examSession: undefined, hasSolutions: false })
  })
})

describe("payload de edición", () => {
  it("al dejar de ser examen basta con el tipo", () => {
    assert.deepEqual(examUpdatePayload("NOTES", full), { kind: "NOTES" })
  })

  it("en un examen manda los tres, y vacío borra", () => {
    assert.deepEqual(examUpdatePayload("EXAM", empty), { kind: "EXAM", academicYear: "", examSession: "", hasSolutions: false })
    assert.deepEqual(examUpdatePayload("EXAM", full), {
      kind: "EXAM",
      academicYear: "2024-2025",
      examSession: "Ordinaria de enero",
      hasSolutions: true,
    })
  })
})

describe("examIssues", () => {
  it("solo valida si es un examen", () => {
    assert.deepEqual(examIssues("NOTES", { ...empty, academicYear: "mal" }), [])
  })

  it("acepta vacío y un curso válido", () => {
    assert.deepEqual(examIssues("EXAM", empty), [])
    assert.deepEqual(examIssues("EXAM", full), [])
  })

  it("rechaza un curso mal escrito o con años no consecutivos y una convocatoria larga", () => {
    assert.equal(examIssues("EXAM", { ...empty, academicYear: "2024-2026" })[0]?.field, "academicYear")
    assert.equal(examIssues("EXAM", { ...empty, academicYear: "24-25" })[0]?.field, "academicYear")
    assert.equal(examIssues("EXAM", { ...empty, examSession: "x".repeat(61) })[0]?.field, "examSession")
    assert.deepEqual(examIssues("EXAM", { ...empty, examSession: "x".repeat(60) }), [])
  })
})
