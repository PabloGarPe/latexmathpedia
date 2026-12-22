import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { dfaOfRegex, countByLength, enumerate, regexEquivalence } from "../automata/language-ops.ts"
import type { Graph } from "../graphs/graph.ts"
import { planarity } from "./planarity.ts"
import { checkTournament, countHamiltonianPaths, hamiltonianCircuit, hamiltonianPath, isTransitive, landau, scores, strongComponents } from "./tournaments.ts"

const B = (n: number) => BigInt(n)
const graph = (n: number, edges: [number, number][], directed = false): Graph => ({ names: Array.from({ length: n }, (_, i) => String(i + 1)), edges: edges.map(([from, to]) => ({ from, to, weight: null })), directed, weighted: false })
const complete = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => Array.from({ length: n - i - 1 }, (_, k) => [i, i + k + 1] as [number, number])).flat()
const bipartite = (a: number, b: number): [number, number][] => Array.from({ length: a }, (_, i) => Array.from({ length: b }, (_, j) => [i, a + j] as [number, number])).flat()

suite("planaridad", () => {
  test("grafos conocidos", () => {
    assert.equal(planarity(graph(4, complete(4))).planar, true) // K₄
    assert.equal(planarity(graph(5, complete(5))).planar, false) // K₅
    assert.equal(planarity(graph(6, bipartite(3, 3))).planar, false) // K₃,₃
    assert.equal(planarity(graph(5, complete(5).slice(1))).planar, true) // K₅ − e
    assert.equal(planarity(graph(6, bipartite(3, 3).slice(1))).planar, true) // K₃,₃ − e
    const cube: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]
    assert.equal(planarity(graph(8, cube)).planar, true)
    const petersen: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 5], [1, 6], [2, 7], [3, 8], [4, 9], [5, 7], [7, 9], [9, 6], [6, 8], [8, 5]]
    const p = planarity(graph(10, petersen))
    assert.equal(p.planar, false)
    assert.equal(p.containsK33, false) // no contiene K₃,₃ como subgrafo: hace falta Kuratowski con subdivisiones
  })
  test("fórmula de Euler V − E + F = 1 + C", () => {
    const wheel = graph(6, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [5, 0], [5, 1], [5, 2], [5, 3], [5, 4]])
    const r = planarity(wheel)
    assert.equal(r.planar, true)
    assert.equal(r.faces, 6) // 6 − 10 + F = 2
    const two = planarity(graph(7, [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 6], [6, 3]]))
    assert.equal(two.components, 2)
    assert.equal(two.faces, 1 + 2 - 7 + 7)
  })
  test("cuenta de grafos planos etiquetados: 1023 con 5 vértices y 32 071 con 6", () => {
    for (const [n, expected] of [[5, 1023], [6, 32071]] as const) {
      const pairs = complete(n)
      let planar = 0
      for (let mask = 0; mask < 1 << pairs.length; mask++) {
        const edges = pairs.filter((_, i) => mask & (1 << i))
        if (planarity(graph(n, edges)).planar) planar++
      }
      assert.equal(planar, expected, `n = ${n}`)
    }
  })
  test("lazos y aristas repetidas no cuentan", () => {
    const r = planarity(graph(3, [[0, 1], [0, 1], [1, 1], [1, 2]]))
    assert.equal(r.loops, 1)
    assert.equal(r.repeated, 1)
    assert.equal(r.simpleEdges, 2)
  })
})

suite("torneos", () => {
  const random = (n: number, seed: number) => {
    let s = seed
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648
    const wins = Array.from({ length: n }, () => new Array<boolean>(n).fill(false))
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) rnd() < 0.5 ? (wins[i][j] = true) : (wins[j][i] = true)
    return wins
  }
  test("el camino por inserción es hamiltoniano en cualquier torneo", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const wins = random(2 + (seed % 7), seed)
      const { path } = hamiltonianPath(wins)
      assert.equal(new Set(path).size, wins.length)
      for (let i = 0; i + 1 < path.length; i++) assert.equal(wins[path[i]][path[i + 1]], true)
    }
  })
  test("teorema de Rédei: el número de caminos hamiltonianos es impar", () => {
    for (let seed = 1; seed <= 40; seed++) assert.equal(countHamiltonianPaths(random(3 + (seed % 5), seed)) % 2, 1)
  })
  test("teorema de Camion y puntuaciones de Landau", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const wins = random(3 + (seed % 5), seed)
      const strong = strongComponents(wins).length === 1
      assert.equal(hamiltonianCircuit(wins) !== null, strong)
      assert.equal(landau([...scores(wins)].sort((a, b) => a - b)), true)
    }
    assert.equal(landau([0, 0, 3]), false)
  })
  test("transitivo y validación", () => {
    const wins = [[false, true, true], [false, false, true], [false, false, false]]
    assert.equal(isTransitive(wins), true)
    assert.equal(checkTournament(graph(3, [[0, 1], [1, 2]], true)).ok, false)
    assert.equal(checkTournament(graph(3, [[0, 1], [1, 0], [0, 2], [1, 2]], true)).ok, false)
    assert.equal(checkTournament(graph(3, [[0, 1], [1, 2], [2, 0]], true)).ok, true)
  })
})

suite("lenguajes regulares", () => {
  test("equivalencias clásicas", () => {
    const eq = (a: string, b: string) => {
      const r = regexEquivalence(a, b)
      assert.ok(r.ok, `${a} / ${b}`)
      return r.value.result
    }
    assert.equal(eq("(a|b)*", "(a*b*)*").equivalent, true)
    assert.equal(eq("a*a", "aa*").equivalent, true)
    assert.equal(eq("(a+b)*", "a*+b*").equivalent, false)
    const different = eq("(ab)*", "a*b*")
    assert.equal(different.equivalent, false)
    assert.equal(different.counterexample, "a") // a*b* acepta "a" y (ab)* no
  })
  test("palabras y recuento por longitud", () => {
    const dfa = dfaOfRegex("(a|b)*")
    assert.ok(dfa.ok)
    assert.deepEqual(countByLength(dfa.value, 5), [B(1), B(2), B(4), B(8), B(16), B(32)])
    const ab = dfaOfRegex("a(b|c)*")
    assert.ok(ab.ok)
    assert.deepEqual(enumerate(ab.value, 2, 50).words, ["a", "ab", "ac"])
    assert.deepEqual(countByLength(ab.value, 3), [B(0), B(1), B(2), B(4)])
    assert.equal(enumerate(dfa.value, 10, 5).truncated, true)
  })
})
