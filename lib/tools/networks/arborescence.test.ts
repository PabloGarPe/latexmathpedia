import assert from "node:assert/strict"
import { describe as suite, it as test } from "node:test"
import type { Graph } from "../graphs/graph.ts"
import { minimumArborescence } from "./arborescence.ts"
import { graphOf, randomGraph, seeded } from "./testing.ts"

// Oráculo: todas las elecciones de un arco de entrada por nodo (menos la raíz). Es arborescencia si, siguiendo los
// padres desde cualquier nodo, se llega a la raíz sin dar vueltas.
function bruteArborescence(graph: Graph, root: number): number | null {
  const n = graph.names.length
  const incoming = graph.names.map((_, v) => graph.edges.flatMap((edge, i) => (edge.to === v && edge.from !== v ? [i] : [])))
  let best: number | null = null
  const parent = Array<number>(n).fill(-1)
  const choose = (v: number) => {
    if (v === n) {
      for (let start = 0; start < n; start++) {
        let at = start
        for (let hops = 0; at !== root; hops++) {
          if (hops > n) return
          at = graph.edges[parent[at]].from
        }
      }
      const cost = parent.reduce((sum, e) => sum + (e < 0 ? 0 : (graph.edges[e].weight as number)), 0)
      if (best === null || cost < best) best = cost
      return
    }
    if (v === root) return choose(v + 1)
    for (const e of incoming[v]) {
      parent[v] = e
      choose(v + 1)
    }
    parent[v] = -1
  }
  choose(0)
  return best
}

function isArborescence(graph: Graph, tree: number[], root: number) {
  const n = graph.names.length
  if (tree.length !== n - 1) return false
  const parent = Array<number>(n).fill(-1)
  for (const e of tree) {
    if (parent[graph.edges[e].to] >= 0 || graph.edges[e].to === root) return false
    parent[graph.edges[e].to] = graph.edges[e].from
  }
  for (let start = 0; start < n; start++) {
    let at = start
    for (let hops = 0; at !== root; hops++) {
      if (hops > n || parent[at] < 0) return false
      at = parent[at]
    }
  }
  return true
}

suite("Arborescencia de coste mínimo (Chu-Liu/Edmonds)", () => {
  test("sin ciclos entre los arcos más baratos, basta con elegirlos", () => {
    const graph = graphOf("R-A 3\nR-B 5\nA-B 2\nB-C 1", true)
    const result = minimumArborescence(graph, 0)
    assert.ok(result.ok)
    assert.equal(result.cost, 6)
    assert.equal(result.rounds, 1)
  })

  test("un ciclo se contrae y se deshace (coste 15)", () => {
    // Los arcos más baratos de A, B y C forman el ciclo A→B→C→A; entrar al ciclo desde R cuesta 10 por A, 12 por B.
    const graph = graphOf("R-A 10\nR-B 12\nA-B 2\nB-C 3\nC-A 4", true)
    const result = minimumArborescence(graph, 0)
    assert.ok(result.ok)
    assert.equal(result.rounds, 2)
    assert.equal(result.cost, 15)
    assert.deepEqual(result.steps.map((s) => s.kind), ["start", "choose", "contract", "choose", "expand", "done"])
  })

  test("no existe si un nodo no es alcanzable", () => {
    assert.equal(minimumArborescence(graphOf("R-A 1\nB-A 1", true), 0).ok, false)
    assert.equal(minimumArborescence(graphOf("A-B 1", false), 0).ok, false)
  })

  test("coincide con la búsqueda exhaustiva en grafos aleatorios", () => {
    const random = seeded(4242)
    let withCycles = 0
    for (let run = 0; run < 400; run++) {
      const graph = randomGraph(random, 2 + Math.floor(random() * 5), 0.55, true, 1, 9)
      const root = Math.floor(random() * graph.names.length)
      const expected = bruteArborescence(graph, root)
      const result = minimumArborescence(graph, root)
      if (expected === null) assert.equal(result.ok, false, `grafo ${run}`)
      else {
        assert.ok(result.ok, `grafo ${run}`)
        assert.equal(result.cost, expected, `coste del grafo ${run}`)
        assert.ok(isArborescence(graph, result.tree, root), `forma del grafo ${run}`)
        if (result.rounds > 1) withCycles++
      }
    }
    assert.ok(withCycles > 40, "el generador produce contracciones")
  })

  test("también con pesos que se repiten y varias contracciones anidadas", () => {
    const random = seeded(7)
    for (let run = 0; run < 300; run++) {
      const graph = randomGraph(random, 4 + Math.floor(random() * 3), 0.7, true, 1, 3)
      const expected = bruteArborescence(graph, 0)
      const result = minimumArborescence(graph, 0)
      if (expected === null) assert.equal(result.ok, false)
      else {
        assert.ok(result.ok)
        assert.equal(result.cost, expected, `grafo ${run}`)
      }
    }
  })
})
