import assert from "node:assert/strict"
import { describe as suite, it as test } from "node:test"
import { fordMooreBellman } from "./ford-moore-bellman.ts"
import { bellmanFord, pathTo } from "./shortest.ts"
import { graphOf, randomGraph, seeded } from "./testing.ts"

suite("Ford-Moore-Bellman", () => {
  test("ejemplo con costes negativos: distancias y niveles", () => {
    const graph = graphOf("S-A 4\nS-B 5\nB-A -3\nA-C 2\nB-C 6", true)
    const result = fordMooreBellman(graph, 0)
    assert.equal(result.negativeCycle, null)
    assert.deepEqual(result.dist, [0, 2, 5, 4])
    // Nivel 1: los caminos de un arco; nivel 2: A baja a 2 por B y C se alcanza con 6; nivel 3: C baja a 4.
    assert.deepEqual(result.steps[1].dist, [0, 4, 5, Infinity])
    assert.deepEqual(result.steps[2].dist, [0, 2, 5, 6])
    assert.deepEqual(result.steps[3].dist, [0, 2, 5, 4])
  })

  test("muestra el ciclo negativo", () => {
    const graph = graphOf("S-A 1\nA-B 2\nB-C -5\nC-A 1\nC-T 3", true)
    const result = fordMooreBellman(graph, 0)
    assert.ok(result.negativeCycle)
    assert.deepEqual(result.negativeCycle.nodes.map((i) => graph.names[i]).sort(), ["A", "B", "C"])
    assert.equal(result.negativeCycle.cost, -2)
    assert.equal(result.steps.length, graph.names.length + 1)
  })

  test("un ciclo negativo no alcanzable desde el origen no cuenta", () => {
    const result = fordMooreBellman(graphOf("S-A 1\nX-Y -3\nY-X 1", true), 0)
    assert.equal(result.negativeCycle, null)
  })

  test("coincide con Bellman-Ford (distancias y existencia del ciclo) y el ciclo es negativo", () => {
    const random = seeded(909)
    let withCycle = 0
    for (let run = 0; run < 300; run++) {
      const graph = randomGraph(random, 2 + Math.floor(random() * 6), 0.4, true, -4, 9)
      const source = Math.floor(random() * graph.names.length)
      const a = fordMooreBellman(graph, source)
      const b = bellmanFord(graph, source)
      assert.equal(a.negativeCycle !== null, b.negativeCycle !== null, `grafo ${run}`)
      if (a.negativeCycle) {
        withCycle++
        assert.ok(a.negativeCycle.cost < 0)
        a.negativeCycle.nodes.forEach((node, i) => {
          const edge = graph.edges[a.negativeCycle!.edges[i]]
          assert.equal(edge.from, node)
          assert.equal(edge.to, a.negativeCycle!.nodes[(i + 1) % a.negativeCycle!.nodes.length])
        })
      } else {
        assert.deepEqual(a.dist, b.dist, `grafo ${run}`)
        // El nivel k tiene la distancia mínima con a lo sumo k arcos: es monótono.
        for (let k = 1; k < a.steps.length; k++) a.steps[k].dist.forEach((value, j) => assert.ok(value <= a.steps[k - 1].dist[j]))
        for (let j = 0; j < graph.names.length; j++) {
          if (a.dist[j] === Infinity || j === source) continue
          const path = pathTo(a.predNode, a.predEdge, source, j)
          assert.ok(path)
          assert.equal(path.edges.reduce((sum, e) => sum + (graph.edges[e].weight as number), 0), a.dist[j])
        }
      }
    }
    assert.ok(withCycle > 20)
  })
})
