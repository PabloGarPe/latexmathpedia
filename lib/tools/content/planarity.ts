import type { ToolSection } from "../registry.ts"

export const planarityContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Decide si un grafo es **plano** (se puede dibujar en el plano sin que se crucen las aristas) y, si lo es, cuántas **caras** tiene su dibujo. Comprueba la **fórmula de Euler**, las cotas de aristas y si contiene $K_5$ o $K_{3,3}$.`,
  },
  {
    title: "Resultados",
    body: `Para un grafo conexo plano, $V-E+F=2$ (en general, $V-E+F=1+C$ con $C$ componentes conexas). Si $V\\ge3$ y es plano, $E\\le3V-6$ y, si además es bipartito, $E\\le2V-4$; son condiciones **necesarias**, no suficientes. El **teorema de Kuratowski** dice que es plano si y solo si no contiene una subdivisión de $K_5$ ni de $K_{3,3}$. Por eso $K_5$ y $K_{3,3}$ son los grafos no planos mínimos, y el grafo de Petersen no es plano aunque no contenga $K_{3,3}$ como subgrafo.

La herramienta simplifica el grafo (quita los vértices de grado $\\le1$ y suprime los de grado 2, lo que no cambia la planaridad) y comprueba de forma exacta si alguna ordenación cíclica de los vecinos de cada vértice da $V-E+F=2$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `La rueda con 5 radios tiene $V=6$, $E=10$ y es plana con $F=2-6+10=6$ caras. $K_4$ es plano ($E=6\\le3\\cdot4-6=6$) y $K_5$ no ($E=10>9$).`,
  },
]
