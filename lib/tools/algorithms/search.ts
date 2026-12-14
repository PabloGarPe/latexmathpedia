// Búsqueda lineal y binaria con traza: cada paso es una comparación con un elemento del array.

export type SearchStep = {
  // Posición comparada en este paso (null en el estado inicial).
  index: number | null
  // Tramo que sigue siendo candidato (binaria).
  low: number
  high: number
  comparisons: number
  found: boolean
  note: string
}

export type SearchResult = { steps: SearchStep[]; foundAt: number | null; comparisons: number }

export function linearSearch(array: number[], target: number): SearchResult {
  const steps: SearchStep[] = [{ index: null, low: 0, high: array.length - 1, comparisons: 0, found: false, note: `Se busca ${target} desde el principio.` }]
  for (let i = 0; i < array.length; i++) {
    const found = array[i] === target
    steps.push({
      index: i,
      low: i,
      high: array.length - 1,
      comparisons: i + 1,
      found,
      note: `Comparar ${array[i]} (posición ${i}) con ${target}: ${found ? "son iguales, encontrado" : "distintos, se sigue"}.`,
    })
    if (found) return { steps, foundAt: i, comparisons: i + 1 }
  }
  steps.push({ index: null, low: array.length, high: array.length - 1, comparisons: array.length, found: false, note: `Se ha recorrido todo el array: ${target} no está.` })
  return { steps, foundAt: null, comparisons: array.length }
}

// El array tiene que estar ordenado de menor a mayor.
export function binarySearch(array: number[], target: number): SearchResult {
  let low = 0
  let high = array.length - 1
  let comparisons = 0
  const steps: SearchStep[] = [{ index: null, low, high, comparisons, found: false, note: `Se busca ${target} en las posiciones ${low} a ${high}.` }]
  while (low <= high) {
    const mid = (low + high) >> 1
    comparisons++
    if (array[mid] === target) {
      steps.push({ index: mid, low, high, comparisons, found: true, note: `Posición central ${mid}: ${array[mid]} = ${target}, encontrado.` })
      return { steps, foundAt: mid, comparisons }
    }
    const goesRight = array[mid] < target
    steps.push({
      index: mid,
      low,
      high,
      comparisons,
      found: false,
      note: `Posición central ⌊(${low} + ${high}) / 2⌋ = ${mid}: ${array[mid]} ${goesRight ? "<" : ">"} ${target}, se descarta la mitad ${goesRight ? "izquierda" : "derecha"} y queda ${goesRight ? `${mid + 1} a ${high}` : `${low} a ${mid - 1}`}.`,
    })
    if (goesRight) low = mid + 1
    else high = mid - 1
  }
  steps.push({ index: null, low, high, comparisons, found: false, note: `El tramo candidato se ha quedado vacío: ${target} no está.` })
  return { steps, foundAt: null, comparisons }
}
