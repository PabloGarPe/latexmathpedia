import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { QuizDto, QuizUserStatsDto } from "./api/quizzes.ts"
import { boostCandidates } from "./league.ts"

const quizzes = [{ id: 1 }, { id: 2 }, { id: 3 }] as QuizDto[]
const stat = (quizId: number, lastAttemptAt?: string): QuizUserStatsDto => ({ quizId, totalAttempts: 1, lastAttemptAt })

describe("boostCandidates", () => {
  it("solo los de la asignatura con algún intento en el mes o después", () => {
    const stats = [
      stat(1, "2026-12-10T10:00:00Z"), // este mes
      stat(2, "2026-11-20T10:00:00Z"), // antes: no puede tener intentos en diciembre
      stat(99, "2026-12-10T10:00:00Z"), // de otra asignatura
    ]
    assert.deepEqual(boostCandidates(quizzes, stats, "2026-12"), [1])
  })

  it("un mes pasado incluye los que se hicieron después, que pueden tener intentos en él", () => {
    const stats = [stat(1, "2026-12-10T10:00:00Z"), stat(2, "2026-11-20T10:00:00Z"), stat(3, "2026-10-02T10:00:00Z")]
    assert.deepEqual(boostCandidates(quizzes, stats, "2026-11"), [1, 2])
  })

  it("cuenta el mes en hora de Madrid", () => {
    // 23:30 UTC del 30 de noviembre ya es 1 de diciembre en Madrid.
    assert.deepEqual(boostCandidates(quizzes, [stat(1, "2026-11-30T23:30:00Z")], "2026-12"), [1])
  })

  it("ignora fechas ausentes o inválidas", () => {
    assert.deepEqual(boostCandidates(quizzes, [stat(1), stat(2, "no es una fecha")], "2026-12"), [])
  })
})
