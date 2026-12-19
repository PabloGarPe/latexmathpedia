import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { activityFromStats, subjectProgress } from "./activity.ts"
import type { QuizDto, QuizUserStatsDto } from "./api/quizzes.ts"

const stat = (quizId: number, totalAttempts: number, bestScore: number, lastAttemptAt?: string): QuizUserStatsDto => ({
  quizId,
  totalAttempts,
  bestScore,
  lastAttemptAt,
})

describe("activityFromStats", () => {
  it("pasa cada resumen a una fila, la actividad más reciente primero", () => {
    const rows = activityFromStats([
      stat(1, 2, 6.5, "2026-12-01T10:00:00Z"),
      stat(2, 1, 9, "2026-12-05T10:00:00Z"),
      stat(3, 4, 5, "2026-12-03T10:00:00Z"),
    ])
    assert.deepEqual(
      rows.map((row) => row.quizId),
      [2, 3, 1],
    )
    assert.deepEqual(rows[2], { quizId: 1, count: 2, best: 6.5, lastAt: "2026-12-01T10:00:00Z" })
  })

  it("ignora lo que no tiene id o no tiene intentos, y no falla sin datos", () => {
    assert.deepEqual(activityFromStats(undefined), [])
    assert.deepEqual(activityFromStats([]), [])
    const rows = activityFromStats([{ totalAttempts: 3, bestScore: 8 }, stat(4, 0, 0), stat(5, 1, 7, "2026-12-01T10:00:00Z")])
    assert.deepEqual(
      rows.map((row) => row.quizId),
      [5],
    )
  })

  it("sin fecha del último intento va al final", () => {
    const rows = activityFromStats([stat(1, 1, 5), stat(2, 1, 6, "2026-12-01T10:00:00Z")])
    assert.deepEqual(
      rows.map((row) => [row.quizId, row.lastAt]),
      [
        [2, "2026-12-01T10:00:00Z"],
        [1, null],
      ],
    )
  })
})

const quiz = (id: number, subjectId: number, subjectName: string): QuizDto => ({ id, subject: { id: subjectId, name: subjectName } }) as QuizDto

describe("subjectProgress", () => {
  const quizzes = [quiz(1, 10, "Álgebra"), quiz(2, 10, "Álgebra"), quiz(3, 20, "Cálculo"), quiz(4, 30, "Física")]

  it("cuenta N de M por asignatura, primero las empezadas (la más reciente arriba) y luego las suscritas sin empezar", () => {
    const activity = activityFromStats([stat(1, 1, 5, "2026-12-01T10:00:00Z"), stat(3, 2, 7, "2026-12-04T10:00:00Z")])
    const rows = subjectProgress(activity, quizzes, [{ id: 30, name: "Física" }])
    assert.deepEqual(
      rows.map((row) => [row.name, row.done, row.total]),
      [
        ["Cálculo", 1, 1],
        ["Álgebra", 1, 2],
        ["Física", 0, 1],
      ],
    )
  })

  it("no cuenta cuestionarios que ya no están en el catálogo público", () => {
    const activity = activityFromStats([stat(99, 3, 8, "2026-12-01T10:00:00Z")])
    assert.deepEqual(subjectProgress(activity, quizzes, []), [])
  })
})
