import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { graphColoring, nQueens, subsetSum } from "./backtracking.ts"
import { coinChange, editDistance, knapsack01, lcs, matrixChain } from "./dynamic.ts"
import { fractionalKnapsack, greedyCoins, huffman, selectActivities } from "./greedy.ts"

suite("programación dinámica", () => {
  test("mochila 0/1 contra fuerza bruta", () => {
    let seed = 7
    const rnd = (k: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % k
    for (let t = 0; t < 40; t++) {
      const n = 1 + rnd(8)
      const w = Array.from({ length: n }, () => 1 + rnd(9))
      const v = Array.from({ length: n }, () => 1 + rnd(20))
      const cap = 5 + rnd(20)
      let best = 0
      for (let mask = 0; mask < 1 << n; mask++) {
        let ws = 0
        let vs = 0
        for (let i = 0; i < n; i++) if (mask & (1 << i)) (ws += w[i], (vs += v[i]))
        if (ws <= cap) best = Math.max(best, vs)
      }
      const r = knapsack01(w, v, cap)
      assert.equal(r.best, best)
      assert.equal(r.chosen.reduce((s, i) => s + v[i], 0), best)
      assert.ok(r.weight <= cap)
    }
  })
  test("LCS y distancia de edición clásicas", () => {
    assert.equal(lcs("ABCBDAB", "BDCABA").length, 4)
    assert.equal(lcs("ABCBDAB", "BDCABA").sequence.length, 4)
    assert.equal(editDistance("kitten", "sitting").distance, 3)
    assert.equal(editDistance("", "abc").distance, 3)
    const e = editDistance("sunday", "saturday")
    assert.equal(e.distance, 3)
    assert.equal(e.operations.filter((o) => o.op !== "igual").length, 3)
  })
  test("cambio de monedas", () => {
    const r = coinChange([1, 5, 10, 25], 63)
    assert.equal(r.count, 6)
    assert.equal(r.used.reduce((a, b) => a + b, 0), 63)
    assert.equal(coinChange([1, 3, 4], 6).count, 2)
    assert.equal(coinChange([5, 10], 3).count, null)
  })
  test("producto de matrices", () => {
    assert.equal(matrixChain([10, 30, 5, 60]).best, 4500)
    assert.equal(matrixChain([10, 30, 5, 60]).parenthesization, "((A1 A2) A3)")
    assert.equal(matrixChain([30, 35, 15, 5, 10, 20, 25]).best, 15125)
  })
})

suite("voraces", () => {
  test("actividades: óptimo contra fuerza bruta", () => {
    let seed = 3
    const rnd = (k: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % k
    for (let t = 0; t < 40; t++) {
      const n = 2 + rnd(8)
      const acts = Array.from({ length: n }, (_, i) => {
        const s = rnd(20)
        return { name: `a${i}`, start: s, end: s + 1 + rnd(6) }
      })
      let best = 0
      for (let mask = 0; mask < 1 << n; mask++) {
        const pick = acts.filter((_, i) => mask & (1 << i)).sort((a, b) => a.start - b.start)
        if (pick.every((a, i) => i === 0 || pick[i - 1].end <= a.start)) best = Math.max(best, pick.length)
      }
      assert.equal(selectActivities(acts).chosen.length, best)
    }
  })
  test("mochila fraccionaria (CLRS)", () => {
    const r = fractionalKnapsack([{ name: "1", weight: 10, value: 60 }, { name: "2", weight: 20, value: 100 }, { name: "3", weight: 30, value: 120 }], 50)
    assert.equal(r.total, 240)
  })
  test("Huffman (CLRS): coste 224 con 100 símbolos", () => {
    const h = huffman([{ symbol: "a", weight: 45 }, { symbol: "b", weight: 13 }, { symbol: "c", weight: 12 }, { symbol: "d", weight: 16 }, { symbol: "e", weight: 9 }, { symbol: "f", weight: 5 }])
    assert.equal(h.cost, 224)
    assert.equal(h.codes.get("a")!.length, 1)
    // prefijo: ningún código es prefijo de otro
    const codes = [...h.codes.values()]
    for (const a of codes) for (const b of codes) if (a !== b) assert.ok(!b.startsWith(a))
  })
  test("monedas voraz falla con {1, 3, 4} y 6", () => {
    assert.equal(greedyCoins([1, 3, 4], 6).used.length, 3)
    assert.equal(greedyCoins([1, 5, 10, 25], 63).used.length, 6)
  })
})

suite("vuelta atrás", () => {
  test("n reinas: 1, 0, 0, 2, 10, 4, 40, 92", () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => nQueens(n).solutions), [1, 0, 0, 2, 10, 4, 40, 92])
    assert.ok(nQueens(8).nodes < nQueens(8).unprunedNodes / 1000)
  })
  test("suma de subconjuntos contra fuerza bruta", () => {
    const values = [3, 34, 4, 12, 5, 2]
    const r = subsetSum(values, 9)
    let brute = 0
    for (let mask = 0; mask < 1 << values.length; mask++) if (values.reduce((s, v, i) => s + (mask & (1 << i) ? v : 0), 0) === 9) brute++
    assert.equal(r.solutions.length, brute)
    assert.ok(r.nodes <= r.unprunedNodes)
  })
  test("coloreado: triángulo con 3 colores tiene 6; K4 con 3 colores, ninguno", () => {
    assert.equal(graphColoring(3, [[0, 1], [1, 2], [0, 2]], 3).count, 6)
    assert.equal(graphColoring(4, [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], 3).count, 0)
    assert.equal(graphColoring(4, [[0, 1], [1, 2], [2, 3], [3, 0]], 2).count, 2)
  })
})
