import type { ToolSection } from "../registry.ts"

export const gammaContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Probabilidades y cuantiles de una variable **gamma** $\\Gamma(\\alpha,\\lambda)$ con forma $\\alpha$ y tasa $\\lambda$: $P(X\\le x)$, $P(X\\ge x)$, $P(a\\le X\\le b)$ y el valor $x$ que deja una probabilidad dada, con la densidad dibujada.`,
  },
  {
    title: "Fórmulas",
    body: `$$f(x)=\\frac{\\lambda^{\\alpha}}{\\Gamma(\\alpha)}x^{\\alpha-1}e^{-\\lambda x},\\quad x>0,\\qquad E[X]=\\frac{\\alpha}{\\lambda},\\quad \\mathrm{Var}(X)=\\frac{\\alpha}{\\lambda^{2}}$$

La función de distribución es la gamma incompleta regularizada, $F(x)=P(\\alpha,\\lambda x)$. Con $\\alpha=1$ es la **exponencial** de tasa $\\lambda$; con $\\alpha=n$ entero, la suma de $n$ exponenciales independientes (distribución de Erlang, el tiempo hasta el $n$-ésimo suceso de un proceso de Poisson); y la $\\chi^2_k$ es una gamma con $\\alpha=k/2$ y $\\lambda=1/2$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El tiempo hasta recibir 3 llamadas, con una media de 2 por minuto, es $\\Gamma(3,2)$ con media $3/2$ minutos. La probabilidad de que tarde menos de 1,5 minutos es $1-e^{-3}\\left(1+3+\\tfrac{3^2}{2}\\right)\\approx0{,}5768$.`,
  },
]
