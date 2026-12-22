import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { analyzeSorts, groupsAt, parseSorts } from "./card-sorting.ts"
import { estimateTime, memoryStatus, shortTermFit } from "./processor.ts"

suite("procesador humano", () => {
  test("un ciclo de cada tipo da 240 ms, entre 105 y 470 ms (apuntes)", () => {
    const estimate = estimateTime({ perceptual: 1, cognitive: 1, motor: 1 })
    assert.equal(estimate.typical, 240)
    assert.equal(estimate.fast, 105)
    assert.equal(estimate.slow, 470)
  })

  test("varios ciclos suman por tipo", () => {
    const estimate = estimateTime({ perceptual: 2, cognitive: 3, motor: 1 })
    assert.equal(estimate.typical, 200 + 210 + 70)
    assert.deepEqual(estimate.byProcessor.map((item) => item.typical), [200, 210, 70])
  })

  test("memoria sensorial y a corto plazo", () => {
    assert.deepEqual(memoryStatus("visual", 150), { typical: true, fast: false, slow: true })
    assert.equal(memoryStatus("auditory", 2000).typical, false)
    assert.equal(shortTermFit(7), "justo")
    assert.equal(shortTermFit(4), "cabe")
    assert.equal(shortTermFit(12), "no cabe")
  })
})

const sorts = `Fruta: manzana, pera
Verdura: lechuga, tomate

---
Fruta: manzana, pera, tomate
Verdura: lechuga

---
Comida: manzana, pera, lechuga, tomate`

suite("card sorting", () => {
  const parsed = parseSorts(sorts)
  assert.ok(parsed.ok)
  const result = analyzeSorts(parsed.value)
  assert.ok(result.ok)

  test("la similitud es la fracción de participantes que juntan dos tarjetas", () => {
    const { cards, similarity } = result.value
    const at = (a: string, b: string) => similarity[cards.indexOf(a)][cards.indexOf(b)]
    assert.equal(at("manzana", "pera"), 1)
    assert.equal(at("lechuga", "tomate"), 2 / 3)
    assert.equal(at("manzana", "lechuga"), 1 / 3)
    assert.equal(at("pera", "pera"), 1)
  })

  test("la matriz es simétrica y las uniones son n − 1 con similitud decreciente", () => {
    const { similarity, merges, cards } = result.value
    similarity.forEach((row, i) => row.forEach((value, j) => assert.equal(value, similarity[j][i])))
    assert.equal(merges.length, cards.length - 1)
    merges.forEach((merge, i) => i && assert.ok(merge.similarity <= merges[i - 1].similarity + 1e-12))
  })

  test("grupos propuestos por umbral", () => {
    const names = (threshold: number) => groupsAt(result.value, threshold).map((group) => group.map((i) => result.value.cards[i]).sort().join("+"))
    assert.deepEqual(names(0.9), ["manzana+pera", "lechuga", "tomate"])
    assert.deepEqual(names(0.6), ["manzana+pera", "lechuga+tomate"])
    assert.equal(names(0).length, 1)
  })

  test("errores de lectura: tarjeta repetida y línea sin dos puntos", () => {
    assert.ok(!parseSorts("A: x, y\nB: x").ok)
    assert.ok(!parseSorts("sin grupo").ok)
    assert.ok(!analyzeSorts((parseSorts("A: solo") as { ok: true; value: never }).value).ok)
  })
})
