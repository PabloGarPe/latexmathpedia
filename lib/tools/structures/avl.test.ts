// AVL: casos de libro (las cuatro rotaciones) y propiedades con operaciones aleatorias frente a un conjunto.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { balanceFactor, height, inorder, runAvl, type AvlNode, type AvlOp } from "./avl.ts"

const insert = (...keys: number[]): AvlOp[] => keys.map((key) => ({ type: "insert", key }))
const shape = (node: AvlNode | null): string => (node ? (node.left || node.right ? `${node.key}(${shape(node.left)},${shape(node.right)})` : String(node.key)) : "-")
const last = (ops: AvlOp[]) => runAvl(ops).at(-1)!

function check(node: AvlNode | null, low = -Infinity, high = Infinity): number {
  if (!node) return 0
  assert.ok(node.key > low && node.key < high, "orden de búsqueda")
  const l = check(node.left, low, node.key)
  const r = check(node.right, node.key, high)
  assert.ok(Math.abs(l - r) <= 1, `equilibrio en ${node.key}`)
  assert.equal(node.height, 1 + Math.max(l, r), `altura guardada en ${node.key}`)
  return node.height
}

suite("AVL: las cuatro rotaciones", () => {
  test("RR: 10, 20, 30 → rotación simple a la izquierda", () => {
    const step = last(insert(10, 20, 30))
    assert.equal(shape(step.tree), "20(10,30)")
    assert.ok(step.events.some((event) => event.includes("(RR)") && event.includes("rotación simple a la izquierda en 10")))
    assert.equal(step.rotations, 1)
  })
  test("LL: 30, 20, 10 → rotación simple a la derecha", () => {
    const step = last(insert(30, 20, 10))
    assert.equal(shape(step.tree), "20(10,30)")
    assert.ok(step.events.some((event) => event.includes("(LL)")))
  })
  test("LR: 30, 10, 20 → rotación doble", () => {
    const step = last(insert(30, 10, 20))
    assert.equal(shape(step.tree), "20(10,30)")
    assert.ok(step.events.some((event) => event.includes("(LR)")))
    assert.equal(step.rotations, 2)
  })
  test("RL: 10, 30, 20 → rotación doble", () => {
    const step = last(insert(10, 30, 20))
    assert.equal(shape(step.tree), "20(10,30)")
    assert.ok(step.events.some((event) => event.includes("(RL)")))
  })
  test("1 a 7 seguidos dan el árbol perfecto de raíz 4", () => {
    assert.equal(shape(last(insert(1, 2, 3, 4, 5, 6, 7)).tree), "4(2(1,3),6(5,7))")
  })
  test("borrado con dos hijos usa el sucesor y rota si hace falta", () => {
    // 50(30(20,40),70(60,80(-,90))) → borrar 40 y 20 desequilibra el 30 a la izquierda.
    const ops: AvlOp[] = [...insert(50, 30, 70, 20, 40, 60, 80, 90), { type: "delete", key: 20 }, { type: "delete", key: 40 }]
    const step = last(ops)
    check(step.tree)
    assert.deepEqual(inorder(step.tree), [30, 50, 60, 70, 80, 90])
    assert.ok(step.events.some((event) => event.includes("rotación")))
    const two = last([...insert(50, 30, 70, 60, 80), { type: "delete", key: 50 }])
    assert.ok(two.events[0].includes("sucesor en inorden, 60"))
    assert.deepEqual(inorder(two.tree), [30, 60, 70, 80])
  })
  test("repetidos y ausentes no cambian nada", () => {
    const steps = runAvl([...insert(5, 5), { type: "delete", key: 9 }])
    assert.equal(steps[2].changed, false)
    assert.equal(steps[3].changed, false)
    assert.equal(shape(steps[3].tree), "5")
  })
})

suite("AVL: propiedades con operaciones aleatorias", () => {
  test("400 secuencias de 40 operaciones: equilibrado, ordenado y igual a un conjunto", () => {
    let seed = 99
    const next = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
    for (let trial = 0; trial < 400; trial++) {
      const ops: AvlOp[] = Array.from({ length: 40 }, () => ({ type: next() < 0.65 ? "insert" : "delete", key: Math.floor(next() * 30) }))
      const model = new Set<number>()
      const steps = runAvl(ops)
      ops.forEach((op, i) => {
        if (op.type === "insert") model.add(op.key)
        else model.delete(op.key)
        const { tree } = steps[i + 1]
        check(tree)
        assert.deepEqual(inorder(tree), [...model].sort((a, b) => a - b))
        assert.ok(height(tree) <= 1.45 * Math.log2(model.size + 2), "altura de un AVL")
        assert.ok(Math.abs(balanceFactor(tree)) <= 1)
      })
    }
  })
})
