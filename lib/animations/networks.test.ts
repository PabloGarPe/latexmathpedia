import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { maxFlow } from "../tools/networks/flow.ts"
import { arrivals, BAD_TREE, border, costOf, cutOf, cycleWith, dearest, DETOUR, detourFlow, discarded, flowValue, graphOf, hop, hopsOf, KRUSKAL, labelSteps, longestAugmenting, LOOP, NEGATIVE, PIPES, primOrder, push, reachable, slackOf, TOWNS, WAVES, waveAt, type Net } from "./networks.ts"

const subsets = (n: number) => Array.from({ length: 1 << n }, (_, mask) => Array.from({ length: n }, (_, i) => Boolean(mask & (1 << i))))
// El menor valor de un camino elemental, probándolos todos.
function shortest({ links }: Net, target: number, node = 0, seen: number[] = [0]): number {
  if (node === target) return 0
  return Math.min(Infinity, ...links.filter((link) => link.from === node && !seen.includes(link.to)).map((link) => link.weight + shortest({ names: [], at: [], links }, target, link.to, [...seen, link.to])))
}
const conserves = ({ names, links }: Net, flow: number[]) => names.every((_, v) => v === 0 || v === names.length - 1 || links.reduce((sum, link, i) => sum + (link.to === v ? flow[i] : 0) - (link.from === v ? flow[i] : 0), 0) === 0)

describe("caminos de menor valor", () => {
  it("la ola llega a cada vértice con el valor del mejor camino", () => {
    for (const network of Object.values(WAVES)) assert.deepEqual(arrivals(network).d, network.names.map((_, v) => shortest(network, v)))
    assert.deepEqual(arrivals(WAVES.apuntes).d, [0, 2, 3, 5, 8])
  })
  it("las etiquetas se corrigen y la ola que llega tarde se para", () => {
    const [before, after] = [waveAt(WAVES.mapa, 1), waveAt(WAVES.mapa, 3)]
    assert.deepEqual([before.d[2], before.from[2]], [7, 0])
    assert.deepEqual([after.d[2], after.from[2]], [5, 1])
    assert.equal(waveAt(WAVES.mapa, 100).filled[1], 5 / 7)
    assert.ok(waveAt(WAVES.mapa, 100).closed.every(Boolean))
  })
  it("con el arco negativo Dijkstra se queda en 2 y Ford-Moore-Bellman da 1", () => {
    const [short, long] = [labelSteps(NEGATIVE, false), labelSteps(NEGATIVE, true)]
    assert.deepEqual(short.at(-1)?.d, [0, 2, 3, 5, 8])
    assert.equal(short.find((step) => step.ignored !== null)?.ignored, 1)
    assert.deepEqual(long.at(-1)?.d, [0, 1, 3, 5, 8])
    assert.deepEqual(long.at(-1)?.d, NEGATIVE.names.map((_, v) => shortest(NEGATIVE, v)))
    assert.deepEqual(long.map((step) => step.chosen), [null, 1, 2, 3, 1, 4])
  })
  it("sin pesos negativos los dos hacen lo mismo", () => {
    for (const network of Object.values(WAVES)) assert.deepEqual(labelSteps(network, true), labelSteps(network, false))
  })
  it("cada vuelta al circuito suma lo mismo", () => {
    const { links } = LOOP.net(-5)
    assert.equal(links[1].weight + links[2].weight + links[3].weight, LOOP.lap(-5))
    assert.equal(links[0].weight + links[1].weight + links[4].weight, LOOP.straight)
  })
})

describe("flujo máximo", () => {
  it("devolver flujo conserva y sube de 7 a 9", () => {
    for (const delta of [0, 1, 2]) assert.ok(conserves(DETOUR.net, detourFlow(delta)))
    assert.equal(flowValue(DETOUR.net, detourFlow(0)), 7)
    assert.deepEqual(hopsOf(DETOUR.net, DETOUR.flow, [0, 1, 2, 3]).map(({ forward, slack }) => [forward, slack]), [[true, 3], [false, 2], [true, 5]])
    const best = maxFlow(graphOf(DETOUR.net, true), 0, 3, "bfs")
    assert.ok(best.ok && best.value === 9 && flowValue(DETOUR.net, detourFlow(2)) === 9)
    assert.ok(!reachable(DETOUR.net, detourFlow(2))[3])
  })
  it("el ejemplo de los apuntes: dos envíos, el segundo devolviendo", () => {
    const network = PIPES.apuntes
    let flow = network.links.map(() => 0)
    const paths: number[][] = []
    for (let path = longestAugmenting(network, flow); path; path = longestAugmenting(network, flow)) {
      paths.push(path)
      flow = push(flow, hopsOf(network, flow, path))
      assert.ok(conserves(network, flow))
    }
    assert.deepEqual(paths, [[0, 1, 2, 4], [0, 2, 1, 3, 4]])
    assert.deepEqual(flow, [2, 1, 2, 1, 1, 1])
    assert.deepEqual(reachable(network, flow), [true, true, true, true, false])
  })
  it("con los tubos de 1000, la peor elección manda de uno en uno", () => {
    let flow = PIPES.mil.links.map(() => 0)
    let sends = 0
    for (let path = longestAugmenting(PIPES.mil, flow); path; path = longestAugmenting(PIPES.mil, flow), sends++) {
      assert.equal(slackOf(hopsOf(PIPES.mil, flow, path)), 1)
      flow = push(flow, hopsOf(PIPES.mil, flow, path))
    }
    assert.deepEqual([sends, flowValue(PIPES.mil, flow)], [2000, 2000])
  })
  it("por cualquier corte pasa el flujo, y el más estrecho mide lo mismo", () => {
    const flow = [2, 1, 2, 1, 1, 1]
    const cuts = subsets(3).map((inner) => cutOf(PIPES.apuntes, flow, [true, ...inner, false]))
    assert.ok(cuts.every((cut) => cut.net === 3 && cut.capacity >= 3))
    assert.equal(cuts.filter((cut) => cut.capacity === 3).length, 1)
  })
  it("no se puede ir por un arco saturado ni devolver por uno vacío", () => {
    assert.equal(hop(PIPES.apuntes, [2, 0, 0, 0, 0, 0], 0, 1)?.slack, 0)
    assert.equal(hop(PIPES.apuntes, [0, 0, 0, 0, 0, 0], 2, 1)?.slack, 0)
    assert.equal(hop(PIPES.apuntes, [0, 0, 0, 0, 0, 0], 0, 4), null)
  })
})

describe("árbol de unión de valor mínimo", () => {
  const isTree = (edges: number[]) => {
    const seen = new Set([0])
    for (let i = 0; i < 8; i++) for (const e of edges) if (seen.has(TOWNS.links[e].from) || seen.has(TOWNS.links[e].to)) [TOWNS.links[e].from, TOWNS.links[e].to].forEach((v) => seen.add(v))
    return edges.length === 7 && seen.size === 8
  }
  const trees = subsets(13).map((pick) => pick.flatMap((on, i) => (on ? [i] : []))).filter(isTree)
  it("Prim desde cualquier sitio y Kruskal dan el más barato de todos", () => {
    const cheapest = Math.min(...trees.map(costOf))
    assert.equal(trees.filter((tree) => costOf(tree) === cheapest).length, 1)
    for (let start = 0; start < 8; start++) assert.deepEqual([...primOrder(start)].sort(), [...KRUSKAL].sort())
    assert.equal(costOf(KRUSKAL), cheapest)
    assert.equal(cheapest, 32)
    assert.equal(discarded(7).length, 4)
  })
  it("un árbol no es mínimo si y solo si algún cambio lo abarata", () => {
    const improves = (tree: number[]) => TOWNS.links.some((link, i) => !tree.includes(i) && TOWNS.links[dearest(cycleWith(tree, i))].weight > link.weight)
    assert.ok(isTree(BAD_TREE))
    for (const tree of trees) assert.equal(improves(tree), costOf(tree) !== 32)
  })
  it("la arista más barata que sale de cualquier zona está en el árbol mínimo", () => {
    for (const inside of subsets(8)) if (inside.includes(true) && inside.includes(false)) assert.ok(KRUSKAL.includes(border(inside)[0]))
  })
})
