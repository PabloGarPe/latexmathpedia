import type { ToolSection } from "../registry.ts"

export const backtrackingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Explora con **vuelta atrás** (backtracking) el problema de las $n$ reinas, la suma de subconjuntos y el coloreado de grafos con $m$ colores. Cuenta las soluciones y compara los **nodos visitados con poda** con los del árbol completo.`,
  },
  {
    title: "Cómo funciona",
    body: `El espacio de soluciones es un árbol implícito: cada nivel decide una componente. En cada nodo se comprueba si el prefijo es **prometedor**; si no, se poda la rama entera y se vuelve atrás. Sin poda el coste es exponencial ($n^n$ para las reinas, $2^n$ para subconjuntos, $m^n$ para el coloreado); la poda no cambia el orden en el peor caso pero reduce muchísimo el trabajo real. En las reinas se visitan unos miles de nodos frente a $8^8\\approx1{,}7\\cdot10^7$ hojas.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Las 8 reinas tienen $92$ soluciones. Un triángulo se colorea con 3 colores de $3!=6$ formas y no se puede con 2; el cuadrado se colorea de 2 formas con 2 colores.`,
  },
]
