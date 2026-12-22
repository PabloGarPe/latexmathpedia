import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { analyse, cohesion, cycles, parseClass, parseModules } from "./design-metrics.ts"
import { SYMPTOMS, VARIATIONS } from "./design-symptoms.ts"

const modules = (text: string) => {
  const r = parseModules(text)
  assert.ok(r.ok, r.ok ? "" : r.error)
  return r.value
}

suite("métricas de paquetes", () => {
  test("inestabilidad, abstracción y distancia de Martin", () => {
    const r = analyse(modules("ui [0/10] -> core, util\ncore [5/10] -> util\nutil [1/10] ->"))
    const by = Object.fromEntries(r.metrics.map((x) => [x.name, x]))
    assert.equal(by.ui.instability, 1) // Ce = 2, Ca = 0
    assert.equal(by.util.instability, 0) // Ce = 0, Ca = 2
    assert.equal(by.core.instability, 0.5)
    assert.equal(by.core.distance, 0) // A = 0,5; I = 0,5
    assert.equal(by.util.distance, 0.9)
    assert.equal(by.util.zone, "zona de dolor (estable y concreto)")
    assert.equal(r.cycles.length, 0)
    assert.equal(r.sdpViolations.length, 0)
  })
  test("ciclos y violaciones del principio de dependencias estables", () => {
    assert.deepEqual(cycles(modules("a -> b\nb -> c\nc -> a\nd -> a")), [["a", "b", "c"]])
    const r = analyse(modules("a [0/1] -> b\nb [0/1] -> c d\nc\nd"))
    // b es menos estable (I=2/3) que a? a: Ce=1, Ca=0 → 1; b: Ca=1, Ce=2 → 2/3: a→b cumple (b más estable). b→c, b→d cumplen.
    assert.equal(r.sdpViolations.length, 0)
    const bad = analyse(modules("x [0/1] -> y\ny [0/1] -> z\nz [0/1] -> w\nw [0/1]\nq [0/1] -> x y z w"))
    assert.ok(bad.metrics.every((m) => m.instability >= 0 && m.instability <= 1))
  })
  test("errores de lectura", () => {
    assert.ok(!parseModules("a -> b").ok)
    assert.ok(!parseModules("a [3/2] ->\nb ->").ok)
  })
  test("un ciclo cuenta en Ca y Ce por igual", () => {
    for (let t = 0; t < 50; t++) {
      const n = 3 + (t % 5)
      const text = Array.from({ length: n }, (_, i) => `m${i} [1/4] -> ${Array.from({ length: n }, (_, j) => j).filter((j) => j !== i && ((i * 7 + j * 3 + t) % 3 === 0)).map((j) => `m${j}`).join(" ")}`).join("\n")
      const r = analyse(modules(text))
      assert.equal(r.metrics.reduce((s, m) => s + m.ca, 0), r.metrics.reduce((s, m) => s + m.ce, 0))
    }
  })
})

suite("cohesión", () => {
  const cls = (text: string) => {
    const r = parseClass(text)
    assert.ok(r.ok)
    return cohesion(r.value)
  }
  test("dos responsabilidades separadas dan LCOM4 = 2", () => {
    const c = cls("calcular(): salario horas\nbonus(): salario\nimprimir(): formato\npdf(): formato")
    assert.equal(c.lcom4, 2)
    assert.deepEqual(c.components.map((g) => g.length), [2, 2])
    assert.equal(c.disjointPairs, 4)
    assert.equal(c.sharingPairs, 2)
    assert.equal(c.lcom1, 2)
  })
  test("una clase cohesiva: LCOM4 = 1 y LCOM* = 0", () => {
    const c = cls("a: x y\nb: x y\nc: x y")
    assert.equal(c.lcom4, 1)
    assert.equal(c.lcomHS, 0)
    assert.equal(c.lcom1, 0)
  })
  test("LCOM* de Henderson-Sellers: (m − Σμ/a)/(m − 1)", () => {
    // m = 4; x lo usan 3 métodos, y 1; Σμ/a = 2 → (4 − 2)/3
    const c = cls("a: x\nb: x\nc: x\nd: y")
    assert.equal(c.lcomHS, Math.round((2 / 3) * 1e6) / 1e6)
  })
})

suite("datos de patrones", () => {
  test("66 síntomas, todos completos, y los 14 «quiero variar»", () => {
    assert.equal(SYMPTOMS.length, 66)
    assert.ok(SYMPTOMS.every((s) => s.group && s.see.length > 10 && s.to))
    assert.equal(VARIATIONS.length, 14)
    assert.ok(SYMPTOMS.some((s) => s.to.includes("Observer")))
  })
})
