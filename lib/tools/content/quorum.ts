import type { ToolSection } from "../registry.ts"

export const quorumContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dada una base de datos replicada en $N$ nodos, con escrituras confirmadas por $W$ réplicas y lecturas que consultan $R$, indica si hay **consistencia fuerte**, cuántas caídas tolera, la **probabilidad de leer un dato antiguo** y la disponibilidad de lectura y escritura dado un porcentaje de nodos disponibles.`,
  },
  {
    title: "Fórmulas",
    body: `Si $R+W>N$ los conjuntos de lectura y de escritura siempre se solapan y la lectura ve la última escritura (comparando marcas de versión). Si $W>N/2$ dos escrituras concurrentes no pueden confirmarse en conjuntos disjuntos, así que se detecta el conflicto. Una lectura devuelve un dato antiguo solo si sus $R$ nodos están todos entre los $N-W$ sin la última escritura: $P=\\binom{N-W}{R}/\\binom{N}{R}$. La disponibilidad es la probabilidad de que al menos $W$ (o $R$) nodos estén vivos: $\\sum_{k\\ge W}\\binom{N}{k}p^k(1-p)^{N-k}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $N=3$, $R=W=2$ se cumple $R+W=4>3$: consistencia fuerte, tolera la caída de 1 nodo y la probabilidad de dato antiguo es $0$. Con $R=W=1$, $P=\\binom{2}{1}/\\binom{3}{1}=2/3$: la lectura falla a la última escritura dos de cada tres veces.`,
  },
]
