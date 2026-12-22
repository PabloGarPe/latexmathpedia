import type { ToolSection } from "../registry.ts"

export const estimationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Estimadores **puntuales** de los parámetros de un modelo a partir de una muestra: por el **método de los momentos** (igualar momentos teóricos y muestrales) y por **máxima verosimilitud** (el valor que maximiza $L(\\theta)=\\prod f(x_i;\\theta)$), con la logverosimilitud, el **error estándar asintótico** $1/\\sqrt{nI(\\theta)}$ y un intervalo de confianza asintótico. Para $U(0,\\theta)$ compara con exactitud sesgo, varianza y error cuadrático medio de los estimadores.`,
  },
  {
    title: "Resultados",
    body: `Bernoulli y geométrica: $\\hat p=\\bar X$ y $\\hat p=1/\\bar X$. Poisson: $\\hat\\lambda=\\bar X$. Exponencial: $\\hat\\lambda=1/\\bar X$ (sesgado: $E[\\hat\\lambda]=n\\lambda/(n-1)$). Normal: $\\hat\\mu=\\bar X$ y $\\hat\\sigma^2=\\frac1n\\sum(x_i-\\bar X)^2$, sesgado frente a $S^2$ con $n-1$. Uniforme $U(0,\\theta)$: el MLE es $X_{(n)}$ y el de los momentos $2\\bar X$; el primero tiene sesgo $-\\theta/(n+1)$ pero ECM menor, y $\\frac{n+1}{n}X_{(n)}$ es insesgado con ECM $\\theta^2/(n(n+2))$. No es un modelo regular (el soporte depende de $\\theta$) y no hay información de Fisher.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para los datos 2, 4, 4, 4, 5, 5, 7, 9 de una normal, $\\hat\\mu=5$ y el MLE de la varianza es $32/8=4$ (el insesgado es $32/7\\approx4{,}571$). Con $n=1$ en $U(0,\\theta)$, los tres estimadores tienen ECM $\\theta^2/3$.`,
  },
]
