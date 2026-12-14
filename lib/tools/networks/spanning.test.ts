import assert from "node:assert/strict"
import { describe as suite, it as test } from "node:test"
import { connectedComponents, type Graph } from "../graphs/graph.ts"
import { kruskal, prim } from "./spanning.ts"
import { graphOf, randomGraph, seeded } from "./testing.ts"

// Oráculo: todos los subconjuntos de n − c aristas sin ciclos (bosques de expansión), y el de menor peso.
function bruteMinimum(graph: Graph): number {
  const n = graph.names.length
  const size = n - connectedComponents(graph).length
  const edges = graph.edges
  let best = Infinity
  const choose = (from: number, picked: number[]) => {
    if (picked.length === size) {
      const parent = Array.from({ length: n }, (_, i) => i)
      const find = (x: number): number => (parent[x] === x ? x : find(parent[x]))
      for (const e of picked) {
        const a = find(edges[e].from)
        const b = find(edges[e].to)
        if (a === b) return
        parent[a] = b
      }
      best = Math.min(best, picked.reduce((sum, e) => sum + (edges[e].weight ?? 1), 0))
      return
    }
    for (let e = from; e < edges.length; e++) choose(e + 1, [...picked, e])
  }
  choose(0, [])
  return best
}

const WIKI = "A-B 7\nA-D 5\nB-C 8\nB-D 9\nB-E 7\nC-E 5\nD-E 15\nD-F 6\nE-F 8\nE-G 9\nF-G 11"

suite("Prim y Kruskal", () => {
  test("ejemplo clásico: coste 39", () => {
    const graph = graphOf(WIKI, false)
    const a = prim(graph, 0)
    const b = kruskal(graph)
    assert.equal(a.total, 39)
    assert.equal(b.total, 39)
    assert.equal(a.treeEdges.length, 6)
    assert.equal(b.treeEdges.length, 6)
    assert.ok(a.spansAll)
  })

  test("Kruskal descarta la arista que cierra un ciclo y explica por qué", () => {
    const result = kruskal(graphOf("A-B 1\nB-C 2\nA-C 3", false))
    assert.deepEqual(result.steps.filter((s) => s.edge !== null).map((s) => s.accepted), [true, true])
    assert.equal(result.total, 3)
  })

  test("grafo no conexo: Prim cubre su componente y Kruskal da un bosque", () => {
    const graph = graphOf("A-B 2\nC-D 3\nD-E 1", false)
    const a = prim(graph, 0)
    assert.equal(a.spansAll, false)
    assert.equal(a.total, 2)
    const b = kruskal(graph)
    assert.equal(b.components, 2)
    assert.equal(b.total, 6)
  })

  test("los dos coinciden con el mínimo exhaustivo en grafos aleatorios (con pesos negativos y bucles aparte)", () => {
    const random = seeded(77)
    for (let run = 0; run < 150; run++) {
      const graph = randomGraph(random, 2 + Math.floor(random() * 5), 0.55, false, run % 2 ? -3 : 1, 9)
      const expected = bruteMinimum(graph)
      assert.equal(kruskal(graph).total, expected, `Kruskal, grafo ${run}`)
      const start = Math.floor(random() * graph.names.length)
      const result = prim(graph, start)
      if (result.spansAll) assert.equal(result.total, expected, `Prim, grafo ${run}`)
    }
  })

  test("cada paso de Prim añade la arista más barata de las que salen del árbol", () => {
    const graph = graphOf(WIKI, false)
    const result = prim(graph, 0)
    for (let i = 1; i < result.steps.length - 1; i++) {
      const before = result.steps[i - 1].candidates
      const edge = result.steps[i].edge as number
      assert.ok(before.includes(edge))
      assert.ok(before.every((e) => (graph.edges[e].weight as number) >= (graph.edges[edge].weight as number)))
    }
  })
})
