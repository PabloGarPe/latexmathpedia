import assert from "node:assert/strict"
import { describe as suite, it as test } from "node:test"
import type { Graph } from "../graphs/graph.ts"
import { maxFlow, minCut, type Strategy } from "./flow.ts"
import { graphOf, randomGraph, seeded } from "./testing.ts"

// Oráculo: el flujo máximo es la capacidad del menor corte (Ford-Fulkerson): se prueban todos los conjuntos S con
// el origen y sin el destino.
function bruteMinCut(graph: Graph, source: number, sink: number): number {
  const n = graph.names.length
  let best = Infinity
  for (let mask = 0; mask < 1 << n; mask++) {
    if (!(mask & (1 << source)) || mask & (1 << sink)) continue
    let capacity = 0
    for (const edge of graph.edges) if (mask & (1 << edge.from) && !(mask & (1 << edge.to))) capacity += edge.weight as number
    best = Math.min(best, capacity)
  }
  return best
}

function checkFlow(graph: Graph, flow: number[], capacity: number[], source: number, sink: number, value: number) {
  const balance = Array<number>(graph.names.length).fill(0)
  graph.edges.forEach((edge, i) => {
    assert.ok(flow[i] >= 0 && flow[i] <= capacity[i], `flujo dentro de la capacidad en ${i}`)
    balance[edge.from] -= flow[i]
    balance[edge.to] += flow[i]
  })
  graph.names.forEach((_, v) => {
    if (v === source) assert.equal(balance[v] + 0, 0 - value)
    else if (v === sink) assert.equal(balance[v] + 0, value)
    else assert.equal(balance[v] + 0, 0, `conservación en ${graph.names[v]}`)
  })
}

// Red de CLRS (figura 26.1): flujo máximo 23.
const CLRS = "s-v1 16\ns-v2 13\nv2-v1 4\nv1-v3 12\nv3-v2 9\nv2-v4 14\nv4-v3 7\nv3-t 20\nv4-t 4"

suite("Flujo máximo", () => {
  for (const strategy of ["bfs", "dfs"] as Strategy[]) {
    test(`red de CLRS con ${strategy}: flujo 23 y flujo válido`, () => {
      const graph = graphOf(CLRS, true)
      const result = maxFlow(graph, graph.names.indexOf("s"), graph.names.indexOf("t"), strategy)
      assert.ok(result.ok)
      assert.equal(result.value, 23)
      checkFlow(graph, result.flow, result.capacity, graph.names.indexOf("s"), graph.names.indexOf("t"), 23)
      // El valor sube en cada aumento por lo que se pueda enviar y nunca baja.
      const values = result.steps.map((s) => s.value)
      assert.deepEqual([...values].sort((a, b) => a - b), values)
    })
  }

  test("con el camino en anchura, la red de CLRS usa 4 caminos de aumento", () => {
    const graph = graphOf(CLRS, true)
    const result = maxFlow(graph, graph.names.indexOf("s"), graph.names.indexOf("t"), "bfs")
    assert.ok(result.ok)
    assert.ok(result.steps.length >= 4)
  })

  test("usa arcos hacia atrás cuando hace falta (el caso que atasca a un voraz)", () => {
    const graph = graphOf("s-a 1\ns-b 1\na-b 1\na-t 1\nb-t 1", true)
    const result = maxFlow(graph, 0, graph.names.indexOf("t"), "dfs")
    assert.ok(result.ok)
    assert.equal(result.value, 2)
  })

  test("coincide con el corte mínimo exhaustivo en redes aleatorias (BFS y DFS)", () => {
    const random = seeded(31)
    for (let run = 0; run < 200; run++) {
      const n = 3 + Math.floor(random() * 5)
      const graph = randomGraph(random, n, 0.5, true, 0, 9)
      const source = 0
      const sink = n - 1
      const expected = bruteMinCut(graph, source, sink)
      for (const strategy of ["bfs", "dfs"] as Strategy[]) {
        const result = maxFlow(graph, source, sink, strategy)
        assert.ok(result.ok)
        assert.equal(result.value, expected, `red ${run} con ${strategy}`)
        checkFlow(graph, result.flow, result.capacity, source, sink, expected)
        // El corte que deja Ford-Fulkerson: separa origen y destino, solo tiene arcos saturados de S a T y su
        // capacidad es el flujo máximo (y el mínimo de todos los cortes).
        const cut = minCut(graph, result)
        assert.ok(cut.source.includes(source) && cut.sink.includes(sink))
        assert.equal(cut.capacity, expected, `corte de la red ${run}`)
        for (const e of cut.edges) assert.equal(result.flow[e], result.capacity[e])
        graph.edges.forEach((edge, i) => {
          if (cut.sink.includes(edge.from) && cut.source.includes(edge.to)) assert.equal(result.flow[i], 0)
        })
      }
    }
  })

  test("con límite se detiene al llegar al valor pedido", () => {
    const graph = graphOf(CLRS, true)
    const result = maxFlow(graph, graph.names.indexOf("s"), graph.names.indexOf("t"), "bfs", undefined, 10)
    assert.ok(result.ok)
    assert.equal(result.value, 10)
  })

  test("rechaza capacidades que no son enteros y origen igual a destino", () => {
    assert.equal(maxFlow(graphOf("a-b 1.5", true), 0, 1, "bfs").ok, false)
    assert.equal(maxFlow(graphOf("a-b 2", true), 0, 0, "bfs").ok, false)
  })
})
