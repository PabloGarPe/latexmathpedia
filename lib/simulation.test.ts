import assert from "node:assert/strict"
import { describe, test } from "node:test"
import {
  buildStartBody,
  clockTone,
  deadlineFrom,
  durationLabel,
  formatClock,
  materialOfUnit,
  parseSession,
  parseSimulationPreset,
  remainingMs,
  simulationHref,
  suggestedMinutes,
  topicRate,
  weakestTopics,
} from "./simulation.ts"

describe("reloj", () => {
  test("formatClock redondea hacia arriba y muestra horas solo si hacen falta", () => {
    assert.equal(formatClock(0), "0:00")
    assert.equal(formatClock(400), "0:01")
    assert.equal(formatClock(65_000), "1:05")
    assert.equal(formatClock(59 * 60_000 + 59_000), "59:59")
    assert.equal(formatClock(3_725_000), "1:02:05")
    assert.equal(formatClock(-5), "0:00")
  })

  test("remainingMs no baja de cero y es nulo sin límite", () => {
    assert.equal(remainingMs(null, 1000), null)
    assert.equal(remainingMs(5000, 1000), 4000)
    assert.equal(remainingMs(5000, 9000), 0)
  })

  test("clockTone avisa en los últimos 5 minutos y en el último", () => {
    assert.equal(clockTone(10 * 60_000), "ok")
    assert.equal(clockTone(5 * 60_000), "warn")
    assert.equal(clockTone(60_001), "warn")
    assert.equal(clockTone(60_000), "danger")
    assert.equal(clockTone(0), "danger")
  })

  test("deadlineFrom usa la duración del servidor, no su reloj", () => {
    const started = "2026-12-19T10:00:00Z"
    assert.equal(deadlineFrom(started, "2026-12-19T10:30:00Z", 1_000_000), 1_000_000 + 30 * 60_000)
    assert.equal(deadlineFrom(started, null, 5), null)
    assert.equal(deadlineFrom(undefined, undefined, 5), null)
  })
})

describe("etiquetas", () => {
  test("durationLabel", () => {
    assert.equal(durationLabel(null), "Sin límite")
    assert.equal(durationLabel(45), "45 min")
    assert.equal(durationLabel(60), "1 h")
    assert.equal(durationLabel(90), "1 h 30 min")
  })

  test("suggestedMinutes: minuto y medio por pregunta en múltiplos de 5", () => {
    assert.equal(suggestedMinutes(10), 15)
    assert.equal(suggestedMinutes(20), 30)
    assert.equal(suggestedMinutes(50), 75)
  })
})

describe("temas flojos", () => {
  const topic = (id: number | null, name: string | null, total: number, correct: number) => ({
    subjectUnitId: id,
    subjectUnitName: name,
    totalQuestions: total,
    correctAnswers: correct,
    incorrectAnswers: total - correct,
  })

  test("topicRate", () => {
    assert.equal(topicRate(topic(1, "A", 4, 3)), 75)
    assert.equal(topicRate(topic(1, "A", 0, 0)), null)
  })

  test("ordena de menos a más aciertos, deja fuera los perfectos y los sin tema", () => {
    const result = weakestTopics([
      topic(1, "Límites", 5, 5),
      topic(2, "Derivadas", 4, 1),
      topic(3, "Integrales", 6, 3),
      topic(null, null, 3, 0),
      topic(4, "Series", 2, 1),
      topic(5, "Vacío", 0, 0),
    ])
    assert.deepEqual(
      result.map((entry) => entry.topic.subjectUnitId),
      [2, 3, 4],
    )
  })

  test("a igualdad gana el tema con más preguntas y se respeta el máximo", () => {
    const result = weakestTopics([topic(1, "A", 2, 1), topic(2, "B", 4, 2), topic(3, "C", 6, 3)], 2)
    assert.deepEqual(
      result.map((entry) => entry.topic.subjectUnitId),
      [3, 2],
    )
  })

  test("sin datos devuelve una lista vacía", () => {
    assert.deepEqual(weakestTopics(undefined), [])
  })
})

describe("buildStartBody", () => {
  test("todos los temas (o ninguno) no mandan filtro y sin límite no manda tiempo", () => {
    assert.deepEqual(buildStartBody({ subjectId: 22, unitIds: [1, 2], allUnits: 2, questionCount: 20, timeLimitMinutes: null }), {
      subjectId: 22,
      questionCount: 20,
    })
    assert.deepEqual(buildStartBody({ subjectId: 22, unitIds: [], allUnits: 2, questionCount: 20, timeLimitMinutes: null }), {
      subjectId: 22,
      questionCount: 20,
    })
  })

  test("un subconjunto de temas y un tiempo se mandan", () => {
    assert.deepEqual(buildStartBody({ subjectId: 22, unitIds: [2], allUnits: 3, questionCount: 10, timeLimitMinutes: 30 }), {
      subjectId: 22,
      subjectUnitIds: [2],
      questionCount: 10,
      timeLimitMinutes: 30,
    })
  })
})

describe("parseSession", () => {
  const valid = {
    simulationId: 7,
    subjectId: 22,
    deadline: 123,
    timeLimitMinutes: 30,
    questions: [{ id: 1, text: "?", options: [] }],
    answers: { "1": 5 },
  }

  test("lee una sesión válida", () => {
    const session = parseSession(JSON.stringify(valid), 22)
    assert.equal(session?.simulationId, 7)
    assert.equal(session?.deadline, 123)
    assert.deepEqual(session?.answers, { 1: 5 })
  })

  test("rechaza otra asignatura, JSON roto y formas inválidas", () => {
    assert.equal(parseSession(JSON.stringify(valid), 23), null)
    assert.equal(parseSession("{no", 22), null)
    assert.equal(parseSession(null, 22), null)
    assert.equal(parseSession(JSON.stringify({ ...valid, questions: [] }), 22), null)
    assert.equal(parseSession(JSON.stringify({ ...valid, simulationId: "7" }), 22), null)
    assert.equal(parseSession(JSON.stringify({ ...valid, deadline: "x" }), 22), null)
  })

  test("un simulacro sin límite guarda deadline nulo", () => {
    assert.equal(parseSession(JSON.stringify({ ...valid, deadline: null }), 22)?.deadline, null)
  })
})

describe("materialOfUnit", () => {
  const pdf = (id: number, unit: number, views: number) => ({ id, name: `p${id}`, viewCount: views, subjectUnit: { id: unit } })
  const quiz = (id: number, unit?: number) => ({ id, name: `q${id}`, subjectUnit: unit ? { id: unit } : undefined })

  test("filtra por tema, ordena los apuntes por vistas y limita pero cuenta todo", () => {
    const result = materialOfUnit(3, [pdf(1, 3, 5), pdf(2, 4, 99), pdf(3, 3, 50), pdf(4, 3, 10)], [quiz(1, 3), quiz(2), quiz(3, 3), quiz(4, 3)], 2)
    assert.deepEqual(result.pdfs.map((p) => p.id), [3, 4])
    assert.equal(result.pdfTotal, 3)
    assert.deepEqual(result.quizzes.map((q) => q.id), [1, 3])
    assert.equal(result.quizTotal, 3)
  })

  test("sin catálogo devuelve vacío", () => {
    const result = materialOfUnit(3, undefined, undefined)
    assert.equal(result.pdfTotal + result.quizTotal, 0)
  })
})

describe("simulacro con parámetros de la ruta (#460)", () => {
  test("simulationHref lleva preguntas y, si hay, minutos", () => {
    assert.equal(simulationHref(3), "/asignaturas/3/simulacro")
    assert.equal(simulationHref(3, { questionCount: 30, timeLimitMinutes: 60 }), "/asignaturas/3/simulacro?preguntas=30&minutos=60")
    assert.equal(simulationHref(3, { questionCount: 30, timeLimitMinutes: null }), "/asignaturas/3/simulacro?preguntas=30")
    assert.equal(simulationHref(3, { timeLimitMinutes: 60 }), "/asignaturas/3/simulacro")
  })

  test("parseSimulationPreset acepta solo valores dentro de los límites del back", () => {
    assert.deepEqual(parseSimulationPreset("30", "60"), { questionCount: 30, timeLimitMinutes: 60 })
    assert.deepEqual(parseSimulationPreset("10", null), { questionCount: 10, timeLimitMinutes: null })
    assert.deepEqual(parseSimulationPreset("50", "181"), { questionCount: 50, timeLimitMinutes: null })
    assert.equal(parseSimulationPreset("9", "60"), undefined)
    assert.equal(parseSimulationPreset("51", "60"), undefined)
    assert.equal(parseSimulationPreset("2e1", null), undefined)
    assert.equal(parseSimulationPreset(null, "60"), undefined)
  })
})
