import type { ToolSection } from "../registry.ts"

export const tournamentContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Un **torneo** es un grafo dirigido con exactamente un arco entre cada par de vértices. La herramienta comprueba que lo es, calcula las **puntuaciones** (victorias de cada vértice), construye un **camino hamiltoniano** insertando los vértices de uno en uno y, si el torneo es fuertemente conexo, un **circuito hamiltoniano**.`,
  },
  {
    title: "Resultados",
    body: `**Teorema de Rédei:** todo torneo tiene un camino hamiltoniano (y el número de caminos hamiltonianos es impar). Se construye así: para insertar $v$ en el camino $p_1\\to\\dots\\to p_k$, se pone al principio si $v\\to p_1$, al final si $p_k\\to v$ y, si no, entre $p_i$ y $p_{i+1}$ para el primer $i$ con $p_i\\to v\\to p_{i+1}$. **Teorema de Camion:** un torneo con $n\\ge3$ vértices es fuertemente conexo si y solo si tiene un circuito hamiltoniano. Un torneo es **transitivo** (sin ciclos) si y solo si sus puntuaciones son $0,1,\\dots,n-1$. **Condición de Landau:** $s_1\\le\\dots\\le s_n$ son las puntuaciones de algún torneo si y solo si $\\sum_{i\\le k}s_i\\ge\\binom k2$ para todo $k$, con igualdad en $k=n$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con los arcos $1\\to2$, $2\\to3$, $3\\to1$, $1\\to4$, $2\\to4$, $4\\to3$ las puntuaciones son $(2,2,1,1)$, el torneo es fuertemente conexo y el circuito hamiltoniano es $1\\to2\\to4\\to3\\to1$.`,
  },
]
