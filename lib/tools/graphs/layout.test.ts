// Pruebas de la disposición de los diagramas: nada se sale del dibujo ni se solapa, y las aristas se curvan donde toca.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { layoutDiagram, type DiagramEdge, type DiagramNode } from "./layout.ts"

const nodes = (...ids: string[]): DiagramNode[] => ids.map((id) => ({ id }))
const edge = (from: string, to: string, label?: string): DiagramEdge => ({ from, to, label })

function check(placed: ReturnType<typeof layoutDiagram>) {
  for (const node of placed.nodes) {
    assert.ok(node.x - node.r >= -0.5 && node.x + node.r <= placed.width + 0.5, `${node.id} dentro del ancho`)
    assert.ok(node.y - node.r >= -0.5 && node.y + node.r <= placed.height + 0.5, `${node.id} dentro del alto`)
  }
  for (const [i, a] of placed.nodes.entries()) {
    for (const b of placed.nodes.slice(i + 1)) {
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, `${a.id} y ${b.id} no se solapan`)
    }
  }
}

suite("disposición de diagramas", () => {
  test("círculo: nodos separados y dentro del dibujo", () => {
    for (const n of [1, 2, 3, 5, 8, 14, 30]) {
      const ids = Array.from({ length: n }, (_, i) => `q${i}`)
      check(layoutDiagram({ nodes: nodes(...ids), edges: ids.slice(1).map((id, i) => edge(ids[i], id)), directed: true, kind: "circle", width: 700 }))
    }
  })
  test("capas: el inicial a la izquierda y una capa por distancia", () => {
    const placed = layoutDiagram({
      nodes: [{ id: "q0", start: true }, ...nodes("q1", "q2", "q3")],
      edges: [edge("q0", "q1"), edge("q0", "q2"), edge("q1", "q3"), edge("q2", "q3")],
      directed: true,
      kind: "layers",
      width: 700,
    })
    check(placed)
    const x = Object.fromEntries(placed.nodes.map((node) => [node.id, node.x]))
    assert.ok(x.q0 < x.q1 && x.q1 === x.q2 && x.q2 < x.q3)
    assert.ok(placed.startArrow && placed.startArrow.x2 < x.q0)
  })
  test("capas: si no caben en el ancho, el dibujo se ensancha", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h"]
    const placed = layoutDiagram({ nodes: nodes(...ids), edges: ids.slice(1).map((id, i) => edge(ids[i], id)), directed: true, kind: "layers", width: 300 })
    assert.equal(placed.kind, "layers")
    assert.ok(placed.width > 300)
    check(placed)
  })
  test("capas: una cadena larguísima pasa al círculo", () => {
    const ids = Array.from({ length: 30 }, (_, i) => `n${i}`)
    const placed = layoutDiagram({ nodes: nodes(...ids), edges: ids.slice(1).map((id, i) => edge(ids[i], id)), directed: true, kind: "layers", width: 600 })
    assert.equal(placed.kind, "circle")
    check(placed)
  })
  test("árbol: el padre queda centrado sobre sus hijos", () => {
    const placed = layoutDiagram({
      nodes: nodes("r", "a", "b", "c"),
      edges: [edge("r", "a"), edge("r", "b"), edge("a", "c")],
      directed: false,
      kind: "tree",
      width: 600,
    })
    check(placed)
    const at = Object.fromEntries(placed.nodes.map((node) => [node.id, node]))
    assert.ok(at.r.y < at.a.y && at.a.y < at.c.y)
    assert.ok(Math.abs(at.r.x - (at.c.x + at.b.x) / 2) < 1e-9)
  })
  test("las ida y vuelta se separan, y un bucle va con su etiqueta", () => {
    const placed = layoutDiagram({
      nodes: nodes("p", "q"),
      edges: [edge("p", "q", "a"), edge("q", "p", "b"), edge("p", "p", "c")],
      directed: true,
      kind: "layers",
      width: 500,
    })
    assert.equal(placed.edges.length, 3)
    const [pq, qp] = placed.edges.filter((item) => !item.loop)
    assert.notEqual(pq.d, qp.d)
    assert.ok(Math.abs(pq.labelY - qp.labelY) > 10)
    assert.equal(placed.edges.filter((item) => item.loop)[0].label, "c")
  })
  test("las aristas repetidas se unen con las etiquetas juntas", () => {
    const placed = layoutDiagram({ nodes: nodes("p", "q"), edges: [edge("p", "q", "a"), edge("p", "q", "b"), edge("q", "p", "c")], directed: false, kind: "circle", width: 500 })
    assert.equal(placed.edges.length, 1)
    assert.equal(placed.edges[0].label, "a, b, c")
  })
  test("sin nodos", () => {
    assert.equal(layoutDiagram({ nodes: [], edges: [], directed: true, kind: "layers", width: 400 }).nodes.length, 0)
  })
})
