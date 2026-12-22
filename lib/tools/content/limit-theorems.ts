import type { ToolSection } from "../registry.ts"

export const limitTheoremsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Cotas de **Markov** y de **Tchebychev** (válidas para cualquier distribución con esa media y varianza, comparadas con la probabilidad exacta de una normal, una exponencial o una uniforme), probabilidades de una suma o de una media de $n$ variables con el **teorema central del límite** y el tamaño $n$ necesario para un error y una confianza dados.`,
  },
  {
    title: "Resultados",
    body: `**Markov** ($X\\ge0$): $P(X\\ge a)\\le E[X]/a$. **Tchebychev**: $P(|X-\\mu|\\ge\\varepsilon)\\le\\sigma^2/\\varepsilon^2$. Para la media de $n$ variables independientes, $P(|\\bar X-\\mu|\\ge\\varepsilon)\\le\\sigma^2/(n\\varepsilon^2)$, que da la **ley (débil) de los grandes números**.

**TCL**: si $X_i$ son independientes con media $\\mu$ y desviación $\\sigma$, $S_n=\\sum X_i\\approx N(n\\mu,\\,\\sigma\\sqrt n)$ y $\\bar X\\approx N(\\mu,\\,\\sigma/\\sqrt n)$. Para $P(|\\bar X-\\mu|<\\varepsilon)\\ge1-\\alpha$ basta $n\\ge(z_{1-\\alpha/2}\\,\\sigma/\\varepsilon)^2$; con Tchebychev hace falta $n\\ge\\sigma^2/(\\alpha\\varepsilon^2)$, mucho mayor pero garantizado.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con 100 lanzamientos de un dado ($\\mu=3{,}5$, $\\sigma\\approx1{,}708$), la suma es aproximadamente $N(350;\\,17{,}08)$ y $P(S_{100}\\le370)\\approx\\Phi(1{,}17)\\approx0{,}879$. Para estimar una media con $\\sigma=1$ a error $0{,}1$ y confianza 95 %, el TCL pide $n\\ge385$ y Tchebychev, $n\\ge2000$.`,
  },
]
