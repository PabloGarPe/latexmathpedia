// Utilidades de los tests de redes: grafos aleatorios y búsquedas exhaustivas (los oráculos independientes).
import { parseGraph, type Graph } from "../graphs/graph.ts"

export function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

export function graphOf(text: string, directed: boolean, weighted = true, weightCount = 1): Graph {
  const parsed = parseGraph(text, { format: "aristas", directed, weighted, weightCount })
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.value
}

// Grafo aleatorio con nodos 0…n−1 (todos presentes) y aristas con pesos enteros de `low` a `high`; con `extra`, cada
// arista lleva además un coste entero de −2 a 9.
export function randomGraph(random: () => number, n: number, density: number, directed: boolean, low: number, high: number, extra = 0): Graph {
  const lines: string[] = Array.from({ length: n }, (_, i) => `N${i}`)
  for (let a = 0; a < n; a++) {
    for (let b = directed ? 0 : a + 1; b < n; b++) {
      if (a === b || random() > density) continue
      const weight = low + Math.floor(random() * (high - low + 1))
      lines.push(`N${a}-N${b} ${weight}${extra ? ` ${Math.floor(random() * 12) - 2}` : ""}`)
    }
  }
  return graphOf(lines.join("\n"), directed, true, extra ? 2 : 1)
}

export function nodeIndexes(graph: Graph) {
  return graph.names.map((_, i) => i)
}
