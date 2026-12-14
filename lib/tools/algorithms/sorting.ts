// Algoritmos de ordenación con traza: cada comparación, intercambio y escritura es un paso con la foto del
// array, para animarlos y para contar el coste. Todos ordenan de menor a mayor.

export type SortAlgorithm = "bubble" | "selection" | "insertion" | "merge" | "quick" | "heap"

export const SORT_ALGORITHMS: { value: SortAlgorithm; label: string; short: string }[] = [
  { value: "bubble", label: "Burbuja", short: "Burbuja" },
  { value: "selection", label: "Selección", short: "Selección" },
  { value: "insertion", label: "Inserción", short: "Inserción" },
  { value: "merge", label: "Mergesort (mezcla)", short: "Mergesort" },
  { value: "quick", label: "Quicksort (pivote: último)", short: "Quicksort" },
  { value: "heap", label: "Heapsort (montículo)", short: "Heapsort" },
]

export type SortStep = {
  array: number[]
  // Posiciones que se comparan o se tocan en este paso.
  active: number[]
  // Posición del pivote (quicksort) o del elemento que se está colocando.
  pivot: number | null
  // Posiciones que ya están en su lugar definitivo.
  sorted: number[]
  // Tramo con el que se está trabajando (mezcla, partición).
  range: [number, number] | null
  comparisons: number
  swaps: number
  writes: number
  note: string
}

export const MAX_SORT_ITEMS = 40

class Recorder {
  array: number[]
  steps: SortStep[] = []
  comparisons = 0
  swaps = 0
  writes = 0
  sorted = new Set<number>()
  range: [number, number] | null = null
  pivot: number | null = null
  constructor(array: number[]) {
    this.array = [...array]
    this.push([], "Array inicial.")
  }
  push(active: number[], note: string) {
    this.steps.push({
      array: [...this.array],
      active,
      pivot: this.pivot,
      sorted: [...this.sorted].sort((a, b) => a - b),
      range: this.range,
      comparisons: this.comparisons,
      swaps: this.swaps,
      writes: this.writes,
      note,
    })
  }
  // ¿a[i] > a[j]? (se cuenta una comparación)
  greater(i: number, j: number, text?: string): boolean {
    this.comparisons++
    const result = this.array[i] > this.array[j]
    this.push([i, j], text ?? `Comparar ${this.array[i]} (posición ${i}) con ${this.array[j]} (posición ${j}): ${result ? `${this.array[i]} > ${this.array[j]}` : `${this.array[i]} ≤ ${this.array[j]}`}.`)
    return result
  }
  swap(i: number, j: number) {
    if (i === j) return
    ;[this.array[i], this.array[j]] = [this.array[j], this.array[i]]
    this.swaps++
    this.push([i, j], `Intercambiar las posiciones ${i} y ${j}: ahora ${this.array[i]} y ${this.array[j]}.`)
  }
  write(index: number, value: number, text: string) {
    this.array[index] = value
    this.writes++
    this.push([index], text)
  }
  done(index: number) {
    this.sorted.add(index)
  }
}

function bubble(r: Recorder) {
  const n = r.array.length
  for (let end = n - 1; end > 0; end--) {
    let swapped = false
    for (let i = 0; i < end; i++) {
      if (r.greater(i, i + 1)) {
        r.swap(i, i + 1)
        swapped = true
      }
    }
    r.done(end)
    r.push([end], `Fin de la pasada: ${r.array[end]} ya está en su posición ${end}.`)
    if (!swapped) {
      for (let i = 0; i < end; i++) r.done(i)
      r.push([], "Una pasada sin intercambios: el array ya está ordenado, se puede parar.")
      return
    }
  }
  r.done(0)
}

function selection(r: Recorder) {
  const n = r.array.length
  for (let i = 0; i < n - 1; i++) {
    r.pivot = i
    let min = i
    for (let j = i + 1; j < n; j++) {
      if (r.greater(min, j, `Buscar el mínimo: comparar ${r.array[min]} (mínimo actual) con ${r.array[j]} (posición ${j}).`)) min = j
    }
    if (min !== i) r.swap(i, min)
    else r.push([i], `${r.array[i]} ya es el mínimo del resto: no se intercambia.`)
    r.done(i)
  }
  r.pivot = null
  r.done(n - 1)
}

function insertion(r: Recorder) {
  const n = r.array.length
  r.done(0)
  for (let i = 1; i < n; i++) {
    r.pivot = i
    r.push([i], `Se toma ${r.array[i]} (posición ${i}) para insertarlo en la parte ordenada.`)
    let j = i
    while (j > 0 && r.greater(j - 1, j, `Comparar ${r.array[j - 1]} con ${r.array[j]}: ${r.array[j - 1] > r.array[j] ? "hay que desplazarlo" : "ya está en su sitio"}.`)) {
      r.swap(j - 1, j)
      j--
      r.pivot = j
    }
    r.done(i)
  }
  r.pivot = null
}

function merge(r: Recorder, lo: number, hi: number) {
  if (lo >= hi) return
  const mid = (lo + hi) >> 1
  merge(r, lo, mid)
  merge(r, mid + 1, hi)
  r.range = [lo, hi]
  const left = r.array.slice(lo, mid + 1)
  const right = r.array.slice(mid + 1, hi + 1)
  r.push([], `Mezclar ${JSON.stringify(left).replace(/,/g, ", ")} y ${JSON.stringify(right).replace(/,/g, ", ")} (posiciones ${lo} a ${hi}).`)
  let i = 0
  let j = 0
  let k = lo
  while (i < left.length && j < right.length) {
    r.comparisons++
    const takeLeft = left[i] <= right[j]
    r.write(k, takeLeft ? left[i] : right[j], `Comparar ${left[i]} (izq.) con ${right[j]} (der.): ${takeLeft ? `${left[i]} ≤ ${right[j]}` : `${left[i]} > ${right[j]}`}; se escribe ${takeLeft ? left[i] : right[j]} en la posición ${k}.`)
    if (takeLeft) i++
    else j++
    k++
  }
  while (i < left.length) r.write(k++, left[i++], `Sobra ${left[i - 1]} de la mitad izquierda: se copia en la posición ${k - 1}.`)
  while (j < right.length) r.write(k++, right[j++], `Sobra ${right[j - 1]} de la mitad derecha: se copia en la posición ${k - 1}.`)
  if (lo === 0 && hi === r.array.length - 1) for (let x = lo; x <= hi; x++) r.done(x)
}

function quick(r: Recorder, lo: number, hi: number) {
  if (lo > hi) return
  if (lo === hi) {
    r.done(lo)
    return
  }
  r.range = [lo, hi]
  r.pivot = hi
  r.push([hi], `Partir las posiciones ${lo} a ${hi} con pivote ${r.array[hi]} (el último).`)
  let boundary = lo - 1
  for (let j = lo; j < hi; j++) {
    r.comparisons++
    const smaller = r.array[j] < r.array[hi]
    r.push([j, hi], `Comparar ${r.array[j]} con el pivote ${r.array[hi]}: ${smaller ? `${r.array[j]} < ${r.array[hi]}, va a la zona de menores` : `${r.array[j]} ≥ ${r.array[hi]}, se queda a la derecha`}.`)
    if (smaller) {
      boundary++
      r.swap(boundary, j)
    }
  }
  r.pivot = null
  const place = boundary + 1
  r.swap(place, hi)
  r.done(place)
  r.push([place], `El pivote ${r.array[place]} queda en su posición definitiva, ${place}.`)
  quick(r, lo, place - 1)
  quick(r, place + 1, hi)
}

function heap(r: Recorder) {
  const n = r.array.length
  const siftDown = (start: number, size: number) => {
    let i = start
    for (;;) {
      const left = 2 * i + 1
      const right = left + 1
      let largest = i
      if (left < size && r.greater(left, largest)) largest = left
      if (right < size && r.greater(right, largest)) largest = right
      if (largest === i) return
      r.swap(i, largest)
      i = largest
    }
  }
  r.push([], "Fase 1: construir un montículo de máximos (heapify).")
  for (let i = (n >> 1) - 1; i >= 0; i--) siftDown(i, n)
  r.push([0], `Fase 2: se extrae el máximo (${r.array[0]}) y se lleva al final, una y otra vez.`)
  for (let end = n - 1; end > 0; end--) {
    r.swap(0, end)
    r.done(end)
    siftDown(0, end)
  }
  r.done(0)
}

export function runSort(algorithm: SortAlgorithm, input: number[]): SortStep[] {
  const r = new Recorder(input)
  if (algorithm === "bubble") bubble(r)
  else if (algorithm === "selection") selection(r)
  else if (algorithm === "insertion") insertion(r)
  else if (algorithm === "merge") merge(r, 0, input.length - 1)
  else if (algorithm === "quick") quick(r, 0, input.length - 1)
  else heap(r)
  r.range = null
  r.pivot = null
  for (let i = 0; i < input.length; i++) r.done(i)
  r.push([], "Array ordenado.")
  return r.steps
}
