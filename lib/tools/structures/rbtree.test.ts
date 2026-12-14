// Árbol rojinegro: caso a mano (1 a 7) y las cinco propiedades con inserciones aleatorias.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { runRedBlack, type RbNode } from "./rbtree.ts"

const shape = (node: RbNode | null): string => (node ? `${node.key}${node.color}${node.left || node.right ? `(${shape(node.left)},${shape(node.right)})` : ""}` : "-")

function checkProperties(root: RbNode | null) {
  assert.ok(!root || root.color === "N", "la raíz es negra")
  const walk = (node: RbNode | null, low: number, high: number): number => {
    if (!node) return 1
    assert.ok(node.key > low && node.key < high, "orden de búsqueda")
    if (node.color === "R") assert.ok((!node.left || node.left.color === "N") && (!node.right || node.right.color === "N"), `dos rojos seguidos en ${node.key}`)
    const l = walk(node.left, low, node.key)
    const r = walk(node.right, node.key, high)
    assert.equal(l, r, `altura negra en ${node.key}`)
    return l + (node.color === "N" ? 1 : 0)
  }
  walk(root, -Infinity, Infinity)
}

const keysOf = (node: RbNode | null): number[] => (node ? [...keysOf(node.left), node.key, ...keysOf(node.right)] : [])

suite("rojinegro", () => {
  test("1 a 7 seguidos (resultado trazado a mano)", () => {
    const steps = runRedBlack([1, 2, 3, 4, 5, 6, 7])
    assert.equal(shape(steps.at(-1)!.tree), "2N(1N,4R(3N,6N(5R,7R)))")
  })
  test("pasos intermedios del ejemplo", () => {
    const steps = runRedBlack([1, 2, 3, 4])
    assert.equal(shape(steps[1].tree), "1N")
    assert.equal(shape(steps[2].tree), "1N(-,2R)")
    // Insertar 3: línea a la derecha, rotación izquierda en 1.
    assert.equal(shape(steps[3].tree), "2N(1R,3R)")
    assert.ok(steps[3].events.some((event) => event.includes("rotación izquierda en 1")))
    // Insertar 4: tío rojo, recoloreo.
    assert.equal(shape(steps[4].tree), "2N(1N,3N(-,4R))")
    assert.ok(steps[4].events.some((event) => event.includes("recoloreo")))
  })
  test("caso en triángulo: 10, 5, 7 hace dos rotaciones", () => {
    const step = runRedBlack([10, 5, 7]).at(-1)!
    assert.equal(shape(step.tree), "7N(5R,10R)")
    assert.equal(step.rotations, 2)
    assert.ok(step.events.some((event) => event.includes("triángulo")))
  })
  test("repetidos no cambian el árbol", () => {
    const steps = runRedBlack([3, 3])
    assert.equal(steps[2].changed, false)
    assert.equal(shape(steps[2].tree), "3N")
  })
  test("300 secuencias aleatorias cumplen las propiedades", () => {
    let seed = 4242
    const next = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
    for (let trial = 0; trial < 300; trial++) {
      const keys = Array.from({ length: 40 }, () => Math.floor(next() * 60))
      const steps = runRedBlack(keys)
      const seen = new Set<number>()
      keys.forEach((key, i) => {
        seen.add(key)
        checkProperties(steps[i + 1].tree)
        assert.deepEqual(keysOf(steps[i + 1].tree), [...seen].sort((a, b) => a - b))
      })
    }
  })
})
