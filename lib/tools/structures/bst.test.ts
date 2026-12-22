import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { analyze, fibonacciNodes, inorder, levelOrder, maxAvlHeight, minHeight, postorder, preorder, runBst, type BstOp } from "./bst.ts"

const build = (keys: number[], deletes: number[] = [], replacement: "predecessor" | "successor" = "predecessor") => {
  const ops: BstOp[] = [...keys.map((key) => ({ type: "insert" as const, key })), ...deletes.map((key) => ({ type: "delete" as const, key }))]
  return runBst(ops, replacement).at(-1)!.tree
}

suite("árbol binario de búsqueda", () => {
  test("inserciones y recorridos", () => {
    const tree = build([50, 30, 70, 20, 40, 60, 80])
    assert.deepEqual(inorder(tree), [20, 30, 40, 50, 60, 70, 80])
    assert.deepEqual(preorder(tree), [50, 30, 20, 40, 70, 60, 80])
    assert.deepEqual(postorder(tree), [20, 40, 30, 60, 80, 70, 50])
    assert.deepEqual(levelOrder(tree), [50, 30, 70, 20, 40, 60, 80])
  })

  test("borrar con dos hijos usa el máximo del subárbol izquierdo (apuntes) o el mínimo del derecho", () => {
    const keys = [50, 30, 70, 20, 40, 60, 80]
    assert.equal(build(keys, [50])!.key, 40)
    assert.equal(build(keys, [50], "successor")!.key, 60)
    assert.deepEqual(inorder(build(keys, [50])), [20, 30, 40, 60, 70, 80])
    assert.deepEqual(inorder(build(keys, [30, 70])), [20, 40, 50, 60, 80])
    assert.deepEqual(inorder(build(keys, [20, 99])), [30, 40, 50, 60, 70, 80])
  })

  test("sigue siendo de búsqueda tras muchas operaciones aleatorias y coincide con un conjunto", () => {
    let seed = 12345
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
    for (let round = 0; round < 40; round++) {
      const ops: BstOp[] = Array.from({ length: 40 }, () => ({ type: random() < 0.65 ? ("insert" as const) : ("delete" as const), key: Math.floor(random() * 25) }))
      const expected = new Set<number>()
      for (const op of ops) (op.type === "insert" ? expected.add(op.key) : expected.delete(op.key))
      for (const replacement of ["predecessor", "successor"] as const) {
        const tree = runBst(ops, replacement).at(-1)!.tree
        assert.deepEqual(inorder(tree), [...expected].sort((a, b) => a - b))
      }
    }
  })
})

suite("medidas del árbol", () => {
  test("niveles con la raíz en 1: LCI = Σ nᵢ·i", () => {
    const stats = analyze(build([50, 30, 70, 20, 40, 60, 80]))
    assert.deepEqual(stats.perLevel, [1, 2, 4])
    assert.equal(stats.lci, 1 + 4 + 12)
    assert.equal(stats.nodes, 7)
    assert.equal(stats.externalNodes, 8)
    assert.equal(stats.lce, 8 * 4)
  })

  test("identidades con la raíz en el nivel 1: nodos externos = n + 1 y E₀ = I₀ + 2n", () => {
    let seed = 7
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
    for (let round = 0; round < 50; round++) {
      const keys = Array.from({ length: 1 + Math.floor(random() * 30) }, () => Math.floor(random() * 100))
      const stats = analyze(build(keys))
      const i0 = stats.lci - stats.nodes
      const e0 = stats.lce - stats.externalNodes
      assert.equal(stats.externalNodes, stats.nodes + 1)
      assert.equal(e0, i0 + 2 * stats.nodes)
    }
  })

  test("clasificación", () => {
    const full = analyze(build([4, 2, 6, 1, 3, 5, 7])).kinds
    assert.deepEqual(full, { full: true, complete: true, degenerate: false, perfectlyBalanced: true, avl: true, minimalHeight: true })
    const complete = analyze(build([4, 2, 6, 1, 3])).kinds
    assert.equal(complete.full, false)
    assert.equal(complete.complete, true)
    const notComplete = analyze(build([4, 2, 6, 1, 7])).kinds
    assert.equal(notComplete.complete, false)
    const chain = analyze(build([1, 2, 3, 4, 5]))
    assert.equal(chain.kinds.degenerate, true)
    assert.equal(chain.kinds.avl, false)
    assert.equal(chain.kinds.minimalHeight, false)
    assert.equal(chain.height, 5)
    assert.equal(analyze(null).nodes, 0)
  })

  test("árboles de Fibonacci y alturas mínima y máxima", () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(fibonacciNodes), [0, 1, 2, 4, 7, 12, 20])
    assert.equal(maxAvlHeight(7), 4)
    assert.equal(maxAvlHeight(6), 3)
    assert.equal(minHeight(7), 3)
    assert.equal(minHeight(8), 4)
    assert.equal(minHeight(0), 0)
  })
})
