import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  badgeLabel,
  formatPercent,
  rateTone,
  studentRateLabel,
  summarize,
  summaryLine,
  suspectedWrongMessage,
  suspectedWrongOption,
  type QuestionStats,
} from "./question-stats.ts"

const NBSP = "\u00a0"

describe("rateTone", () => {
  it("rojo por debajo de 40, ámbar de 40 a 70 y neutro desde 70", () => {
    assert.equal(rateTone(0), "low")
    assert.equal(rateTone(39.4), "low")
    assert.equal(rateTone(39.6), "mid")
    assert.equal(rateTone(40), "mid")
    assert.equal(rateTone(69.4), "mid")
    assert.equal(rateTone(70), "high")
    assert.equal(rateTone(100), "high")
  })
})

describe("formatPercent", () => {
  it("redondea a entero y no deja partir el signo", () => {
    assert.equal(formatPercent(70), `70${NBSP}%`)
    assert.equal(formatPercent(22.6), `23${NBSP}%`)
    assert.equal(formatPercent(0), `0${NBSP}%`)
  })
})

describe("studentRateLabel", () => {
  it("con porcentaje nulo o ausente no pinta nada", () => {
    assert.equal(studentRateLabel(null, true), null)
    assert.equal(studentRateLabel(undefined, false), null)
  })
  it("a quien acierta o a quien falla una pregunta fácil, el porcentaje normal", () => {
    assert.equal(studentRateLabel(70, true), `Acierta el 70${NBSP}%`)
    assert.equal(studentRateLabel(70, false), `Acierta el 70${NBSP}%`)
    assert.equal(studentRateLabel(15, true), `Acierta el 15${NBSP}%`)
  })
  it("a quien falla una pregunta difícil (<40 %), «Solo la acierta»", () => {
    assert.equal(studentRateLabel(23, false), `Solo la acierta el 23${NBSP}%`)
    assert.equal(studentRateLabel(39.4, false), `Solo la acierta el 39${NBSP}%`)
    assert.equal(studentRateLabel(39.6, false), `Acierta el 40${NBSP}%`)
    assert.equal(studentRateLabel(40, false), `Acierta el 40${NBSP}%`)
    assert.equal(studentRateLabel(0, undefined), `Solo la acierta el 0${NBSP}%`)
  })
})

describe("badgeLabel", () => {
  it("con porcentaje: «30 % de acierto · 42» y su tono", () => {
    assert.deepEqual(badgeLabel({ successRate: 30, totalAnswers: 42 }), { text: `30${NBSP}% de acierto · 42`, tone: "low" })
    assert.deepEqual(badgeLabel({ successRate: 55, totalAnswers: 12 }), { text: `55${NBSP}% de acierto · 12`, tone: "mid" })
    assert.equal(badgeLabel({ successRate: 90, totalAnswers: 30 })?.tone, "high")
  })
  it("por debajo del mínimo, solo las respuestas y en gris", () => {
    assert.deepEqual(badgeLabel({ successRate: null, totalAnswers: 7 }), { text: "7 respuestas", tone: "none" })
    assert.deepEqual(badgeLabel({ successRate: null, totalAnswers: 1 }), { text: "1 respuesta", tone: "none" })
  })
  it("sin respuestas no hay chapa", () => {
    assert.equal(badgeLabel({ successRate: null, totalAnswers: 0 }), null)
    assert.equal(badgeLabel({}), null)
  })
})

const question = (overrides: Partial<QuestionStats> = {}): QuestionStats => ({
  questionId: 1,
  totalAnswers: 40,
  successRate: 25,
  options: [
    { optionId: 10, correct: true, picks: 10, percentage: 25 },
    { optionId: 11, correct: false, picks: 22, percentage: 55 },
    { optionId: 12, correct: false, picks: 8, percentage: 20 },
  ],
  ...overrides,
})

describe("suspectedWrongOption", () => {
  it("una incorrecta más elegida que la correcta sospecha, con su letra", () => {
    const suspect = suspectedWrongOption(question())
    assert.deepEqual(suspect, { optionId: 11, letter: "B", picks: 22, correctPicks: 10 })
    assert.equal(suspectedWrongMessage(suspect!), "Más alumnos eligen B que la correcta: revisa si está bien marcada")
  })
  it("con varias, la más elegida", () => {
    const suspect = suspectedWrongOption(
      question({
        options: [
          { optionId: 1, correct: true, picks: 5 },
          { optionId: 2, correct: false, picks: 12 },
          { optionId: 3, correct: false, picks: 20 },
        ],
      }),
    )
    assert.equal(suspect?.letter, "C")
  })
  it("un empate no sospecha", () => {
    assert.equal(
      suspectedWrongOption(question({ options: [{ optionId: 1, correct: true, picks: 10 }, { optionId: 2, correct: false, picks: 10 }] })),
      null,
    )
  })
  it("sin datos suficientes (porcentaje nulo) no sospecha, aunque haya más votos", () => {
    assert.equal(suspectedWrongOption(question({ successRate: null })), null)
  })
  it("la correcta la más elegida, o ninguna marcada: nada", () => {
    assert.equal(suspectedWrongOption(question({ options: [{ optionId: 1, correct: true, picks: 30 }, { optionId: 2, correct: false, picks: 10 }] })), null)
    assert.equal(suspectedWrongOption(question({ options: [{ optionId: 1, correct: false, picks: 30 }, { optionId: 2, correct: false, picks: 10 }] })), null)
    assert.equal(suspectedWrongOption(question({ options: [] })), null)
  })
})

describe("summarize y summaryLine", () => {
  const stats: QuestionStats[] = [
    question({ questionId: 1, totalAnswers: 42, successRate: 20 }),
    question({ questionId: 2, totalAnswers: 40, successRate: 35 }),
    question({ questionId: 3, totalAnswers: 41, successRate: 80 }),
    question({ questionId: 4, totalAnswers: 6, successRate: null }),
  ]
  it("cuenta alumnos (máximo de respuestas), preguntas medidas y difíciles", () => {
    assert.deepEqual(summarize(stats), { students: 42, hard: 2, measured: 3 })
  })
  it("la línea de resumen", () => {
    assert.equal(summaryLine(summarize(stats)), `42 alumnos han hecho el cuestionario · 2 preguntas por debajo del 40${NBSP}%`)
    assert.equal(summaryLine({ students: 1, hard: 1, measured: 1 }), `1 alumno ha hecho el cuestionario · 1 pregunta por debajo del 40${NBSP}%`)
    assert.equal(summaryLine({ students: 15, hard: 0, measured: 2 }), `15 alumnos han hecho el cuestionario · ninguna pregunta por debajo del 40${NBSP}%`)
  })
  it("sin ninguna pregunta medida no hay línea", () => {
    assert.equal(summaryLine(summarize([question({ successRate: null, totalAnswers: 4 })])), null)
    assert.equal(summaryLine(summarize([])), null)
  })
})
