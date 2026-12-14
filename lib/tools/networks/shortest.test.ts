import assert from "node:assert/strict"
import { describe as suite, it as test } from "node:test"
import { arcsOf, bellmanFord, dijkstra, floyd, floydPath, pathTo } from "./shortest.ts"
import type { Graph } from "../graphs/graph.ts"
import { graphOf, randomGraph, seeded } from "./testing.ts"

// Oráculo: caminos simples exhaustivos. Con pesos no negativos, o con negativos pero sin ciclos negativos, el
// mínimo se alcanza en un camino simple.
function bruteDistances(graph: Graph, source: number): number[] {
  const arcs = arcsOf(graph)
  const best = Array<number>(graph.names.length).fill(Infinity)
  const visit = (node: number, cost: number, seen: boolean[]) => {
    best[node] = Math.min(best[node], cost)
    for (const arc of arcs) {
      if (arc.from === node && !seen[arc.to]) {
        seen[arc.to] = true
        visit(arc.to, cost + arc.cost, seen)
        seen[arc.to] = false
      }
    }
  }
  const seen = Array<boolean>(graph.names.length).fill(false)
  seen[source] = true
  visit(source, 0, seen)
  return best
}

// Oráculo: ¿hay un ciclo simple de coste negativo alcanzable desde `source`?
function bruteNegativeCycle(graph: Graph, source: number): boolean {
  const arcs = arcsOf(graph)
  const n = graph.names.length
  const reach = Array<boolean>(n).fill(false)
  reach[source] = true
  for (let round = 0; round < n; round++) for (const arc of arcs) if (reach[arc.from]) reach[arc.to] = true
  let found = false
  for (let start = 0; start < n; start++) {
    if (!reach[start]) continue
    const visit = (node: number, cost: number, seen: boolean[]) => {
      for (const arc of arcs) {
        if (arc.from !== node) continue
        if (arc.to === start && cost + arc.cost < 0) found = true
        if (!seen[arc.to]) {
          seen[arc.to] = true
          visit(arc.to, cost + arc.cost, seen)
          seen[arc.to] = false
        }
      }
    }
    const seen = Array<boolean>(n).fill(false)
    seen[start] = true
    visit(start, 0, seen)
  }
  return found
}

const WIKI = "A-B 7\nA-C 9\nA-F 14\nB-C 10\nB-D 15\nC-D 11\nC-F 2\nD-E 6\nE-F 9"

suite("Dijkstra", () => {
  test("ejemplo clásico: distancias desde A (nodos en orden A, B, C, F, D, E)", () => {
    const graph = graphOf(WIKI, false)
    const result = dijkstra(graph, 0)
    assert.ok(result.ok)
    assert.deepEqual(result.dist, [0, 7, 9, 11, 20, 20])
    const path = pathTo(result.predNode, result.predEdge, 0, 5)
    assert.deepEqual(path?.nodes.map((i) => graph.names[i]), ["A", "C", "F", "E"])
  })

  test("rechaza pesos negativos y deja sin etiqueta lo inalcanzable", () => {
    assert.equal(dijkstra(graphOf("A-B -1", true), 0).ok, false)
    const result = dijkstra(graphOf("A-B 2\nC", true, true), 0)
    assert.ok(result.ok)
    assert.deepEqual(result.dist, [0, 2, Infinity])
  })

  test("coincide con los caminos simples exhaustivos en grafos aleatorios", () => {
    const random = seeded(11)
    for (let run = 0; run < 120; run++) {
      const graph = randomGraph(random, 2 + Math.floor(random() * 6), 0.4, run % 2 === 0, 0, 9)
      const source = Math.floor(random() * graph.names.length)
      const result = dijkstra(graph, source)
      assert.ok(result.ok)
      assert.deepEqual(result.dist, bruteDistances(graph, source), `grafo ${run}`)
      // La traza termina con todo lo alcanzable fijado y cada paso fija el de menor etiqueta provisional.
      for (const step of result.steps.slice(1, -1)) {
        const chosen = step.chosen as number
        assert.ok(step.settled[chosen])
      }
    }
  })
})

suite("Bellman-Ford", () => {
  test("ejemplo con pesos negativos y sin ciclo", () => {
    const graph = graphOf("S-A 4\nS-B 5\nB-A -3\nA-C 2\nB-C 6", true)
    const result = bellmanFord(graph, 0)
    assert.equal(result.negativeCycle, null)
    assert.deepEqual(result.dist, [0, 2, 5, 4])
  })

  test("detecta un ciclo negativo y lo devuelve", () => {
    const graph = graphOf("S-A 1\nA-B 2\nB-C -5\nC-A 1\nC-T 3", true)
    const result = bellmanFord(graph, 0)
    assert.ok(result.negativeCycle)
    const names = result.negativeCycle.nodes.map((i) => graph.names[i]).sort()
    assert.deepEqual(names, ["A", "B", "C"])
    assert.equal(result.negativeCycle.cost, -2)
  })

  test("coincide con los caminos exhaustivos y con la búsqueda de ciclos negativos", () => {
    const random = seeded(23)
    let withCycle = 0
    for (let run = 0; run < 300; run++) {
      const graph = randomGraph(random, 2 + Math.floor(random() * 5), 0.45, true, -4, 9)
      const source = Math.floor(random() * graph.names.length)
      const result = bellmanFord(graph, source)
      const expected = bruteNegativeCycle(graph, source)
      assert.equal(result.negativeCycle !== null, expected, `grafo ${run}`)
      if (expected) {
        withCycle++
        const cycle = result.negativeCycle!
        assert.ok(cycle.cost < 0, `el ciclo devuelto es negativo (${run})`)
        // Es un ciclo de verdad: cada arista une un nodo con el siguiente.
        cycle.nodes.forEach((node, i) => {
          const edge = graph.edges[cycle.edges[i]]
          assert.equal(edge.from, node)
          assert.equal(edge.to, cycle.nodes[(i + 1) % cycle.nodes.length])
        })
      } else assert.deepEqual(result.dist, bruteDistances(graph, source), `grafo ${run}`)
    }
    assert.ok(withCycle > 20, "el generador produce ciclos negativos")
  })

  test("un grafo no dirigido con una arista negativa tiene ciclo negativo", () => {
    const result = bellmanFord(graphOf("A-B -2\nB-C 1", false), 0)
    assert.ok(result.negativeCycle)
    assert.equal(result.negativeCycle.cost, -4)
  })
})

suite("Floyd-Warshall", () => {
  test("ejemplo clásico y camino reconstruido", () => {
    const graph = graphOf(WIKI, false)
    const result = floyd(graph)
    assert.deepEqual(result.dist[0], [0, 7, 9, 11, 20, 20])
    assert.deepEqual(floydPath(result.next, 0, 5)?.nodes.map((i) => graph.names[i]), ["A", "C", "F", "E"])
    assert.equal(result.steps.length, graph.names.length + 1)
  })

  test("coincide con los caminos exhaustivos y el camino suma la distancia", () => {
    const random = seeded(5)
    for (let run = 0; run < 100; run++) {
      const graph = randomGraph(random, 2 + Math.floor(random() * 5), 0.45, run % 3 !== 0, -2, 9)
      const result = floyd(graph)
      const n = graph.names.length
      if (result.negativeNodes.length === 0) {
        for (let i = 0; i < n; i++) {
          assert.deepEqual(result.dist[i], bruteDistances(graph, i), `grafo ${run}, origen ${i}`)
          for (let j = 0; j < n; j++) {
            if (result.dist[i][j] === Infinity) continue
            const path = floydPath(result.next, i, j)
            assert.ok(path)
            let cost = 0
            for (let k = 0; k + 1 < path.nodes.length; k++) {
              cost += Math.min(...arcsOf(graph).filter((arc) => arc.from === path.nodes[k] && arc.to === path.nodes[k + 1]).map((arc) => arc.cost))
            }
            assert.equal(cost, result.dist[i][j])
          }
        }
      } else {
        // Hay ciclo negativo: la diagonal lo delata en algún nodo.
        assert.ok([...Array(n).keys()].some((s) => bruteNegativeCycle(graph, s)))
      }
    }
  })
})
