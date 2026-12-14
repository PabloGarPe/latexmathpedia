import assert from "node:assert/strict"
import { describe as suite, it as test } from "node:test"
import type { Graph } from "../graphs/graph.ts"
import { flowCost, minimumCostFlow } from "./mincost-flow.ts"
import { graphOf, randomGraph, seeded } from "./testing.ts"

// Oráculo: todos los flujos enteros (de 0 a la capacidad en cada arco) que conservan el flujo en los nodos
// intermedios y envían `value` del origen al destino; el de menor coste.
function bruteMinimumCost(graph: Graph, source: number, sink: number, value: number): number | null {
  const cap = graph.edges.map((e) => e.weight as number)
  const cost = graph.edges.map((e) => e.extra![0])
  const flow = Array<number>(graph.edges.length).fill(0)
  let best: number | null = null
  const visit = (i: number) => {
    if (i === graph.edges.length) {
      const balance = Array<number>(graph.names.length).fill(0)
      graph.edges.forEach((e, k) => {
        balance[e.from] -= flow[k]
        balance[e.to] += flow[k]
      })
      const ok = balance.every((b, v) => (v === source ? b === -value : v === sink ? b === value : b === 0))
      if (ok) {
        const total = flow.reduce((sum, f, k) => sum + f * cost[k], 0)
        if (best === null || total < best) best = total
      }
      return
    }
    for (let f = 0; f <= cap[i]; f++) {
      flow[i] = f
      visit(i + 1)
    }
    flow[i] = 0
  }
  visit(0)
  return best
}

suite("Flujo de coste mínimo (Klein)", () => {
  test("ejemplo: el flujo inicial no es el más barato y se cancela un ciclo", () => {
    // s→a→t cuesta 1+1 y s→b→t cuesta 5+5 (capacidad 2 cada camino); el flujo de 2 sale a 4 por el primer camino.
    const graph = graphOf("s-a 2 1\ns-b 2 5\na-t 2 1\nb-t 2 5\na-b 2 1", true, true, 2)
    const result = minimumCostFlow(graph, 0, graph.names.indexOf("t"), 2)
    assert.ok(result.ok)
    assert.equal(result.cost, 4)
    assert.equal(result.steps[result.steps.length - 1].kind, "final")
  })

  test("valor mayor que el flujo máximo y datos no enteros dan error", () => {
    const graph = graphOf("s-t 3 1", true, true, 2)
    assert.equal(minimumCostFlow(graph, 0, 1, 4).ok, false)
    assert.equal(minimumCostFlow(graphOf("s-t 3 1.5", true, true, 2), 0, 1, 1).ok, false)
    const max = minimumCostFlow(graph, 0, 1, null)
    assert.ok(max.ok)
    assert.equal(max.value, 3)
    assert.equal(max.cost, 3)
  })

  test("coincide con la búsqueda exhaustiva de flujos en redes aleatorias (con costes negativos)", () => {
    const random = seeded(606)
    let cancelled = 0
    for (let run = 0; run < 600; run++) {
      const n = 3 + Math.floor(random() * 3)
      const graph = randomGraph(random, n, 0.55, true, 0, 3, 1)
      if (graph.edges.length > 7) continue
      const source = 0
      const sink = n - 1
      const probe = minimumCostFlow(graph, source, sink, null)
      if (!probe.ok) continue
      const value = Math.floor(random() * (probe.maxValue + 1))
      const result = minimumCostFlow(graph, source, sink, value)
      assert.ok(result.ok)
      const expected = bruteMinimumCost(graph, source, sink, value)
      assert.equal(result.cost, expected, `red ${run}`)
      assert.equal(flowCost(result.flow, result.costs), result.cost)
      // Cada cancelación baja el coste estrictamente.
      for (let k = 1; k < result.steps.length; k++) assert.ok(result.steps[k].cost <= result.steps[k - 1].cost)
      for (const step of result.steps.filter((s) => s.kind === "cancel")) {
        cancelled++
        assert.ok(step.cycle && step.cycle.unitCost < 0)
      }
    }
    assert.ok(cancelled > 10, "el generador produce cancelaciones")
  })
})
