import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { forecast, idealBurndown, parseBacklog, parseNumbers, planSprints, sizing } from "./agile.ts"
import { parseFormat, signals, suggestPatterns } from "./user-stories.ts"

const backlog = (text: string) => {
  const r = parseBacklog(text)
  assert.ok(r.ok, r.ok ? "" : r.error)
  return r.value
}

suite("planificación ágil", () => {
  test("lectura del backlog", () => {
    const s = backlog("Generar lotes: 5 [facturación]\nEstudiar CSB19: 3 pts\nEnviar al banco: 2,5")
    assert.deepEqual(s.map((x) => x.points), [5, 3, 2.5])
    assert.equal(s[0].epic, "facturación")
    assert.ok(!parseBacklog("sin puntos").ok)
  })
  test("tamaño: entre 1/10 y 1/6 de la velocidad", () => {
    assert.equal(sizing(5, 30), "adecuada") // 30/6 = 5
    assert.equal(sizing(3, 30), "adecuada") // 30/10 = 3
    assert.equal(sizing(2, 30), "muy pequeña")
    assert.equal(sizing(8, 30), "grande")
    assert.equal(sizing(31, 30), "demasiado grande")
  })
  test("el reparto respeta la velocidad y conserva el orden y el total", () => {
    let seed = 17
    const rnd = (k: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % k
    for (let t = 0; t < 60; t++) {
      const velocity = 8 + rnd(20)
      const stories = Array.from({ length: 3 + rnd(12) }, (_, i) => ({ name: `h${i}`, points: 1 + rnd(velocity + 3), epic: "" }))
      for (const skip of [false, true]) {
        const plan = planSprints(stories, velocity, skip)
        assert.ok(plan.sprints.every((s) => s.points <= velocity))
        const placed = plan.sprints.flatMap((s) => s.stories).length + plan.unfit.length
        assert.equal(placed, stories.length)
        assert.equal(plan.sprints.reduce((a, s) => a + s.points, 0) + plan.unfit.reduce((a, s) => a + s.points, 0), plan.total)
        if (!skip) {
          const order = plan.sprints.flatMap((s) => s.stories).map((s) => Number(s.name.slice(1)))
          assert.deepEqual(order, [...order].sort((a, b) => a - b))
        }
      }
    }
  })
  test("con huecos se necesitan igual o menos sprints", () => {
    const stories = backlog("a: 7\nb: 7\nc: 3\nd: 3")
    assert.equal(planSprints(stories, 10, false).sprints.length, 3)
    assert.equal(planSprints(stories, 10, true).sprints.length, 2)
  })
  test("previsión y burndown", () => {
    const f = forecast([20, 25, 30], 100)
    assert.equal(f.mean, 25)
    assert.equal(f.optimistic, 4)
    assert.equal(f.probable, 4)
    assert.equal(f.pessimistic, 5)
    assert.equal(f.deviation, 5)
    assert.deepEqual(idealBurndown(10, 5), [10, 8, 6, 4, 2, 0])
    assert.ok(!parseNumbers("20 x").ok)
  })
})

suite("historias de usuario", () => {
  test("formato Como… quiero… para…", () => {
    const f = parseFormat("Como tesorero, quiero generar los lotes de recibos para enviarlos al banco.")
    assert.equal(f.role, "tesorero")
    assert.equal(f.action, "generar los lotes de recibos")
    assert.equal(f.benefit, "enviarlos al banco")
    assert.equal(parseFormat("Quiero algo").role, null)
    assert.equal(parseFormat("Como socio, quiero ver mis recibos").benefit, null)
  })
  test("señales de historia grande", () => {
    const s = signals("Como gestor, quiero gestionar la información de los socios", ["Puede crear y modificar o eliminar socios", "El listado es rápido"])
    assert.ok(s.generic.includes("gestionar") && s.generic.includes("información") && s.generic.includes("rápido"))
    assert.equal(s.connectors.find((c) => c.word === "y")?.count, 1)
    assert.equal(s.criteriaWithConnectors, 1)
  })
  test("los patrones salen en el orden de la guía", () => {
    const names = suggestPatterns("Como admin, quiero gestionar usuarios", ["Crear, modificar y eliminar"]).map((p) => p.id)
    assert.deepEqual(names, ["operaciones"])
    assert.equal(suggestPatterns("xyz", []).length, 2)
  })
})
