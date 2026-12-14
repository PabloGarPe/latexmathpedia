// Ordenación y búsqueda: el resultado siempre es el ordenado, los pasos conservan los elementos y los costes
// coinciden con las fórmulas de libro (n(n−1)/2 para selección, etc.).
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { binarySearch, linearSearch } from "./search.ts"
import { runSort, SORT_ALGORITHMS, type SortAlgorithm } from "./sorting.ts"

const sorted = (values: number[]) => [...values].sort((a, b) => a - b)
const last = (algorithm: SortAlgorithm, values: number[]) => runSort(algorithm, values).at(-1)!
const ascending = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const descending = (n: number) => ascending(n).reverse()
const pairs = (n: number) => (n * (n - 1)) / 2

suite("ordenación: costes de libro", () => {
  test("selección: siempre n(n−1)/2 comparaciones y como mucho n−1 intercambios", () => {
    for (const data of [ascending(8), descending(8), [3, 1, 4, 1, 5, 9, 2, 6]]) {
      const step = last("selection", data)
      assert.equal(step.comparisons, pairs(8))
      assert.ok(step.swaps <= 7)
    }
  })
  test("inserción: n−1 comparaciones si ya está ordenado y n(n−1)/2 comparaciones e intercambios si está al revés", () => {
    const ordered = last("insertion", ascending(8))
    assert.equal(ordered.comparisons, 7)
    assert.equal(ordered.swaps, 0)
    const reversed = last("insertion", descending(8))
    assert.equal(reversed.comparisons, pairs(8))
    assert.equal(reversed.swaps, pairs(8))
  })
  test("burbuja: con el array ordenado para tras una pasada (n−1 comparaciones); al revés hace n(n−1)/2", () => {
    const ordered = last("bubble", ascending(8))
    assert.equal(ordered.comparisons, 7)
    assert.equal(ordered.swaps, 0)
    const reversed = last("bubble", descending(8))
    assert.equal(reversed.comparisons, pairs(8))
    assert.equal(reversed.swaps, pairs(8))
  })
  test("burbuja con [3, 2, 1] (a mano): 3 comparaciones y 3 intercambios", () => {
    const step = last("bubble", [3, 2, 1])
    assert.deepEqual([step.comparisons, step.swaps], [3, 3])
  })
  test("mergesort: entre (n/2)·log₂n y n·log₂n − n + 1 comparaciones", () => {
    const step = last("merge", [5, 2, 8, 1, 9, 3, 7, 4])
    assert.ok(step.comparisons >= 12 && step.comparisons <= 17, String(step.comparisons))
    // En un array ordenado de 8 elementos hace exactamente (n/2)·log₂ n = 12.
    assert.equal(last("merge", ascending(8)).comparisons, 12)
    assert.equal(last("merge", ascending(8)).writes, 8 * 3)
  })
  test("quicksort con pivote al final: en un array ordenado hace n(n−1)/2 comparaciones", () => {
    assert.equal(last("quick", ascending(8)).comparisons, pairs(8))
    assert.ok(last("quick", [4, 2, 6, 1, 3, 5, 7]).comparisons < pairs(7))
  })
  test("heapsort hace del orden de 2n·log₂n comparaciones", () => {
    const step = last("heap", [5, 2, 8, 1, 9, 3, 7, 4])
    assert.ok(step.comparisons <= 2 * 8 * 3)
  })
})

suite("ordenación: propiedades", () => {
  test("los seis algoritmos ordenan 200 arrays aleatorios con repetidos y negativos, y cada paso conserva los elementos", () => {
    let seed = 5
    const next = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
    for (let trial = 0; trial < 200; trial++) {
      const data = Array.from({ length: 1 + Math.floor(next() * 14) }, () => Math.floor(next() * 12) - 4)
      for (const { value } of SORT_ALGORITHMS) {
        const steps = runSort(value, data)
        assert.deepEqual(steps.at(-1)!.array, sorted(data), `${value} ${data}`)
        assert.deepEqual(steps.at(-1)!.sorted, data.map((_, i) => i))
        if (value !== "merge") for (const step of steps) assert.deepEqual(sorted(step.array), sorted(data), `${value} conserva los elementos`)
        assert.equal(steps[0].comparisons, 0)
      }
    }
  })
  test("un solo elemento o vacío no rompe nada", () => {
    for (const { value } of SORT_ALGORITHMS) {
      assert.deepEqual(runSort(value, [7]).at(-1)!.array, [7])
      assert.deepEqual(runSort(value, []).at(-1)!.array, [])
    }
  })
})

suite("búsqueda", () => {
  const data = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]
  test("lineal: encuentra en la posición i con i+1 comparaciones y, si no está, recorre todo", () => {
    const hit = linearSearch(data, 16)
    assert.equal(hit.foundAt, 4)
    assert.equal(hit.comparisons, 5)
    const miss = linearSearch(data, 7)
    assert.equal(miss.foundAt, null)
    assert.equal(miss.comparisons, 10)
  })
  test("binaria con el ejemplo clásico (buscar 23): posiciones centrales 4, 7 y 5", () => {
    const result = binarySearch(data, 23)
    assert.deepEqual(result.steps.filter((step) => step.index !== null).map((step) => step.index), [4, 7, 5])
    assert.equal(result.foundAt, 5)
    assert.equal(result.comparisons, 3)
  })
  test("binaria: nunca más de ⌊log₂ n⌋ + 1 comparaciones y coincide con includes", () => {
    for (let n = 0; n <= 70; n++) {
      const array = Array.from({ length: n }, (_, i) => 2 * i)
      for (let target = -1; target <= 2 * n; target++) {
        const result = binarySearch(array, target)
        assert.equal(result.foundAt !== null, array.includes(target))
        if (result.foundAt !== null) assert.equal(array[result.foundAt], target)
        assert.ok(result.comparisons <= Math.floor(Math.log2(Math.max(n, 1))) + 1 + (n === 0 ? -1 : 0))
      }
    }
  })
})
