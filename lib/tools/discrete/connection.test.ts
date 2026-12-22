import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import type { Graph } from "../graphs/graph.ts"
import { checkArborescence, condensation, cutElements, reach, roots, strongComponentsOf, treeKind, weakComponents } from "./connection.ts"

const make = (n: number, edges: [number, number][], directed: boolean): Graph => ({ names: Array.from({ length: n }, (_, i) => String(i)), edges: edges.map(([from, to]) => ({ from, to, weight: null })), directed, weighted: false })

let seed = 11
const rnd = (k: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % k
const random = (directed: boolean) => {
  const n = 2 + rnd(6)
  const edges: [number, number][] = []
  const seen = new Set<string>()
  for (let i = 0; i < n + rnd(6); i++) {
    const a = rnd(n)
    const b = rnd(n)
    const key = directed ? `${a}-${b}` : `${Math.min(a, b)}-${Math.max(a, b)}`
    if (a !== b && !seen.has(key)) (seen.add(key), edges.push([a, b]))
  }
  return make(n, edges, directed)
}

suite("conexión", () => {
  test("componentes fuertes y raíces frente a la alcanzabilidad directa", () => {
    for (let t = 0; t < 200; t++) {
      const g = random(true)
      const adj: number[][] = g.names.map(() => [])
      g.edges.forEach((e) => adj[e.from].push(e.to))
      const r = adj.map((_, v) => reach(adj, v))
      for (const comp of strongComponentsOf(g)) for (const a of comp) for (const b of comp) assert.ok(r[a][b] && r[b][a])
      assert.deepEqual(roots(g), adj.flatMap((_, v) => (r[v].every(Boolean) ? [v] : [])))
      // Hay raíz ⇔ el grafo condensado tiene un único componente sin arcos de entrada.
      const comps = strongComponentsOf(g)
      const cond = condensation(g, comps)
      const sources = comps.filter((_, i) => !cond.some(([, b]) => b === i)).length
      assert.equal(roots(g).length > 0, sources === 1)
    }
  })
  test("istmos y puntos de corte: quitarlos aumenta las componentes", () => {
    for (let t = 0; t < 100; t++) {
      const g = random(false)
      const base = weakComponents(g).length
      const { bridges, articulation } = cutElements(g)
      for (const [a, b] of bridges) assert.ok(weakComponents({ ...g, edges: g.edges.filter((e) => !((e.from === a && e.to === b) || (e.from === b && e.to === a))) }).length > base)
      for (const v of articulation) {
        const rest = g.edges.filter((e) => e.from !== v && e.to !== v)
        const comps = weakComponents({ ...g, edges: rest }).filter((c) => !(c.length === 1 && c[0] === v)).length
        assert.ok(comps > base)
      }
    }
  })
  test("árbol, bosque y ciclos", () => {
    assert.equal(treeKind(make(4, [[0, 1], [1, 2], [1, 3]], false)).kind, "árbol")
    assert.equal(treeKind(make(4, [[0, 1], [2, 3]], false)).kind, "bosque")
    assert.equal(treeKind(make(3, [[0, 1], [1, 2], [2, 0]], false)).kind, "con ciclos")
    assert.equal(treeKind(make(3, [[0, 1], [1, 2], [2, 0]], false)).cyclomatic, 1)
  })
  test("arborescencia", () => {
    const g = make(5, [[0, 1], [0, 2], [2, 3], [2, 4]], true)
    const a = checkArborescence(g, 0)
    assert.ok(a.ok)
    assert.equal(a.height, 3)
    assert.deepEqual(a.leaves, [1, 3, 4])
    assert.ok(!checkArborescence(g, 1).ok)
    assert.ok(!checkArborescence(make(3, [[0, 1], [0, 2], [1, 2]], true), 0).ok)
  })
})
