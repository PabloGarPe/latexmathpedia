// Montículo binario (mínimos o máximos) sobre un array: inserción con subida, extracción con bajada y
// construcción por heapify (Floyd), con las comparaciones e intercambios de cada paso.

export type HeapMode = "min" | "max"

export type HeapOp = { type: "insert" | "extract"; key: number }

export type HeapStep = {
  label: string
  array: number[]
  highlight: number[]
  events: string[]
  comparisons: number
  swaps: number
}

const before = (mode: HeapMode, a: number, b: number) => (mode === "min" ? a < b : a > b)

type Counters = { comparisons: number; swaps: number }

function siftUp(array: number[], from: number, mode: HeapMode, counters: Counters, events: string[], touched: Set<number>) {
  let i = from
  while (i > 0) {
    const parent = (i - 1) >> 1
    counters.comparisons++
    if (before(mode, array[i], array[parent])) {
      events.push(`${array[i]} ${mode === "min" ? "<" : ">"} ${array[parent]} (su padre, posición ${parent}): se intercambian.`)
      ;[array[i], array[parent]] = [array[parent], array[i]]
      counters.swaps++
      touched.add(i)
      touched.add(parent)
      i = parent
    } else {
      events.push(`${array[i]} ${mode === "min" ? "≥" : "≤"} ${array[parent]} (su padre, posición ${parent}): ya está en su sitio.`)
      break
    }
  }
  if (i === 0 && from > 0) events.push("Ha llegado a la raíz.")
  touched.add(i)
}

function siftDown(array: number[], size: number, from: number, mode: HeapMode, counters: Counters, events: string[], touched: Set<number>) {
  let i = from
  for (;;) {
    const left = 2 * i + 1
    const right = left + 1
    if (left >= size) {
      if (i !== from || events.length === 0) events.push(`${array[i]} (posición ${i}) no tiene hijos: fin.`)
      break
    }
    let child = left
    if (right < size) {
      counters.comparisons++
      if (before(mode, array[right], array[left])) child = right
    }
    counters.comparisons++
    if (before(mode, array[child], array[i])) {
      events.push(`${array[i]} (posición ${i}) y su ${mode === "min" ? "menor" : "mayor"} hijo ${array[child]} (posición ${child}): se intercambian.`)
      ;[array[i], array[child]] = [array[child], array[i]]
      counters.swaps++
      touched.add(i)
      touched.add(child)
      i = child
    } else {
      events.push(`${array[i]} (posición ${i}) ${mode === "min" ? "≤" : "≥"} su ${mode === "min" ? "menor" : "mayor"} hijo ${array[child]}: ya está en su sitio.`)
      break
    }
  }
  touched.add(i)
}

export const isHeap = (array: number[], mode: HeapMode) => array.every((value, i) => i === 0 || !before(mode, value, array[(i - 1) >> 1]))

// `initial`: array de partida que se convierte con heapify (un paso por nodo interno); después, las operaciones.
export function runHeap(mode: HeapMode, initial: number[], ops: HeapOp[]): HeapStep[] {
  const counters: Counters = { comparisons: 0, swaps: 0 }
  const array = [...initial]
  const snapshot = (label: string, events: string[], touched: Iterable<number>): HeapStep => ({
    label,
    array: [...array],
    highlight: [...touched],
    events,
    comparisons: counters.comparisons,
    swaps: counters.swaps,
  })
  const steps: HeapStep[] = [snapshot(initial.length > 0 ? "Array inicial" : "Montículo vacío", [initial.length > 0 ? "Array de partida, todavía sin ordenar como montículo." : "Montículo vacío."], [])]

  if (initial.length > 1) {
    for (let i = (initial.length >> 1) - 1; i >= 0; i--) {
      const events: string[] = []
      const touched = new Set<number>([i])
      siftDown(array, array.length, i, mode, counters, events, touched)
      steps.push(snapshot(`Heapify: bajar la posición ${i}`, events, touched))
    }
  }

  for (const op of ops) {
    const events: string[] = []
    const touched = new Set<number>()
    if (op.type === "insert") {
      array.push(op.key)
      events.push(`Se añade ${op.key} al final (posición ${array.length - 1}).`)
      touched.add(array.length - 1)
      siftUp(array, array.length - 1, mode, counters, events, touched)
      steps.push(snapshot(`Insertar ${op.key}`, events, touched))
    } else if (array.length === 0) {
      events.push("El montículo está vacío: no hay nada que extraer.")
      steps.push(snapshot("Extraer", events, []))
    } else {
      const root = array[0]
      const lastValue = array.pop()!
      events.push(`Se extrae la raíz ${root}.`)
      if (array.length > 0) {
        array[0] = lastValue
        events.push(`El último elemento, ${lastValue}, ocupa la raíz y baja.`)
        touched.add(0)
        siftDown(array, array.length, 0, mode, counters, events, touched)
      }
      steps.push(snapshot(`Extraer ${mode === "min" ? "el mínimo" : "el máximo"} (${root})`, events, touched))
    }
  }
  return steps
}
