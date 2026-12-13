import type { ToolSection } from "../registry.ts"

export const hypergeometricContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La distribución hipergeométrica cuenta los éxitos en una muestra de $n$ elementos extraída **sin reemplazamiento** de una población de $N$ en la que $K$ son éxitos: cartas de una baraja, piezas defectuosas de un lote o bolas de una urna.

Da $P(X=k)$, acumuladas y rangos, con media, varianza, tabla, gráfico y los pasos.`,
  },
  {
    title: "Fórmulas",
    body: `$$P(X=k)=\\frac{\\binom{K}{k}\\binom{N-K}{n-k}}{\\binom{N}{n}},\\qquad \\max(0,\\,n-N+K)\\le k\\le \\min(n,K)$$

$$E[X]=n\\frac KN,\\qquad \\operatorname{Var}(X)=n\\frac KN\\left(1-\\frac KN\\right)\\frac{N-n}{N-1}$$

El último factor, la **corrección por población finita**, es lo que la distingue de la varianza binomial.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En un lote de $N=50$ piezas hay $K=5$ defectuosas y se inspeccionan $n=10$.

**¿Probabilidad de encontrar exactamente una defectuosa?**

$$P(X=1)=\\frac{\\binom{5}{1}\\binom{45}{9}}{\\binom{50}{10}}=0{,}431337$$

**¿Probabilidad de encontrar como mucho dos?** Sumando $k=0,1,2$: $P(X\\le 2)=0{,}951740$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando se muestrea sin devolver y la población es pequeña, porque cada extracción cambia la probabilidad de la siguiente. Si $N$ es mucho mayor que $n$ (regla habitual: $n/N<0{,}05$), se parece a una binomial $B(n,K/N)$.`,
  },
]
