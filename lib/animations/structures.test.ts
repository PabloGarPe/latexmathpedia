import assert from "node:assert/strict"
import { test } from "node:test"
import { seededRandom } from "../random.ts"
import { stringHash } from "../tools/structures/hash-functions.ts"
import { balancedTree, BIG, crowd, HALVES, HASHES, HEAP, heapSpot, inBig, inSmall, levels, longestRun, meanTries, ORDERS, parentOf, pathTo, placeAll, plainTree, popDown, pushUp, RING, ROTATIONS, stillPossible, TABLE, type HeapItem } from "./structures.ts"

test("en orden el árbol normal es una lista y el AVL no", () => {
  assert.equal(levels(plainTree(ORDERS.orden)), 7)
  assert.equal(levels(balancedTree(ORDERS.orden)), 3)
  assert.equal(levels(plainTree(ORDERS.mezcla)), 3)
})

test("cada comparación descarta lo que dice", () => {
  assert.equal(levels(HALVES), 4)
  for (let key = 1; key <= 15; key++) {
    const path = pathTo(HALVES, key)
    assert.ok(path.length <= 4 && path[0] === 8 && path.at(-1) === key)
    const left = path.map((_, seen) => stillPossible(HALVES, key, seen).length)
    assert.deepEqual(left, [15, 7, 3, 1].slice(0, path.length))
    assert.deepEqual(stillPossible(HALVES, key, path.length), [key])
  }
})

test("las rotaciones conservan el orden y acaban en el AVL", () => {
  for (const frames of Object.values(ROTATIONS)) {
    const trees = frames.map(plainTree)
    const all = trees[1].map((node) => node.key)
    for (const tree of trees.slice(1)) assert.deepEqual(tree.map((node) => node.key), all)
    const added = frames[1].at(-1)!
    assert.deepEqual(trees.at(-1), balancedTree([...frames[0], added]))
    assert.ok(trees[1].some(({ balance }) => Math.abs(balance) === 2))
    assert.ok(trees.at(-1)!.every(({ balance }) => Math.abs(balance) <= 1))
  }
  const factor = (keys: number[], key: number) => plainTree(keys).find((node) => node.key === key)!.balance
  assert.deepEqual([factor(ROTATIONS.simple[1], 75), factor(ROTATIONS.simple[1], 90)], [2, 1])
  assert.deepEqual([factor(ROTATIONS.doble[1], 25), factor(ROTATIONS.doble[1], 30)], [2, -1])
})

test("los ejemplos de exploración de los apuntes", () => {
  const slots = (kind: "chaining" | "linear" | "quadratic" | "double", hashes = HASHES) => placeAll(kind, hashes, TABLE).map(({ slot }) => slot)
  assert.deepEqual(slots("linear", [5, 8, 11, 9, 5, 7, 8, 6, 14]), [5, 8, 11, 9, 6, 7, 10, 12, 1])
  assert.deepEqual(slots("quadratic"), [5, 8, 10, 9, 6, 11, 7, 3, 1])
  assert.deepEqual(slots("double"), [5, 8, 10, 11, 4, 9, 6, 7, 1])
  assert.deepEqual(slots("chaining"), HASHES.map((h) => h % TABLE))
  for (const kind of ["linear", "quadratic", "double"] as const) assert.equal(new Set(slots(kind)).size, HASHES.length)
})

test("una tabla llena cuesta más, y con exploración doble menos", () => {
  assert.equal(meanTries("linear", crowd("linear", 0)), 1)
  for (const count of [30, 48, 70, 87]) {
    const [linear, double] = [crowd("linear", count), crowd("double", count)]
    assert.equal(linear.filter(Boolean).length, count)
    assert.equal(double.filter(Boolean).length, count)
    const load = count / RING
    assert.ok(Math.abs(meanTries("double", double) - 1 / (1 - load)) < 0.15 / (1 - load))
    assert.ok(meanTries("linear", linear) > meanTries("double", double) - 0.05)
  }
  assert.equal(longestRun([true, false, true, true]), 3)
})

test("la redispersión de los apuntes", () => {
  assert.equal(BIG, 13)
  assert.deepEqual(inSmall.map(({ slot }) => slot), [5, 2, 2, 3, 5, 3])
  assert.deepEqual(inBig.map(({ item }) => item), [1, 2, 3, 5, 0, 4, 6])
  assert.deepEqual(inBig.map(({ slot }) => slot), [8, 1, 9, 9, 5, 5, 8])
})

test("cosa, saco y caso solo chocan al sumar", () => {
  const slots = (method: "ascii" | "weights32") => new Set(["cosa", "saco", "caso"].map((word) => stringHash(word, TABLE, method, 0).value)).size
  assert.equal(slots("ascii"), 1)
  assert.equal(slots("weights32"), 3)
})

test("el montículo sigue siéndolo y saca de menor a mayor", () => {
  const start: HeapItem[] = HEAP.map((key, id) => ({ id, key }))
  const keys = (items: HeapItem[]) => items.map((item) => item.key)
  const valid = (items: HeapItem[]) => items.every((item, i) => i === 0 || items[parentOf(i)].key <= item.key)
  const added = pushUp(start, { id: 9, key: 13 })
  assert.equal(added.length, 3)
  assert.deepEqual(keys(added.at(-1)!.items), [12, 13, 15, 14, 16, 17, 19, 24, 20])
  const taken = popDown([12, 14, 15, 20, 16, 17, 19, 24, 30].map((key, id) => ({ id, key })))
  assert.deepEqual(keys(taken.at(-1)!.items), [14, 16, 15, 20, 30, 17, 19, 24])
  const random = seededRandom(3)
  let heap: HeapItem[] = []
  for (let id = 0; id < 15; id++) heap = pushUp(heap, { id, key: Math.floor(random() * 99) }).at(-1)!.items
  assert.ok(valid(heap))
  const out: number[] = []
  while (heap.length) {
    out.push(heap[0].key)
    heap = popDown(heap).at(-1)!.items
    assert.ok(valid(heap))
  }
  assert.deepEqual(out, [...out].sort((a, b) => a - b))
  assert.equal(out.length, 15)
  assert.deepEqual([heapSpot(0), heapSpot(2), heapSpot(7)], [[0.5, 0], [0.75, 1], [0.0625, 3]])
})
