import type { ToolSection } from "../registry.ts"

export const normsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula las **normas** $1$, $\\infty$, $2$ y de Frobenius de una matriz y su **número de condición** $\\kappa(A)$, que mide cuánto pueden amplificarse los errores de los datos al resolver $Ax=b$.`,
  },
  {
    title: "Fórmulas",
    body: `$$\\|A\\|_1=\\max_j\\sum_i|a_{ij}|,\\quad \\|A\\|_\\infty=\\max_i\\sum_j|a_{ij}|$$

$$\\|A\\|_2=\\sqrt{\\lambda_{\\max}(A^{T}A)},\\quad \\|A\\|_F=\\sqrt{\\sum_{i,j}a_{ij}^2}$$

$$\\kappa(A)=\\|A\\|\\,\\|A^{-1}\\|\\ge 1,\\qquad \\frac{\\|\\delta x\\|}{\\|x\\|}\\le\\kappa(A)\\,\\frac{\\|\\delta b\\|}{\\|b\\|}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$$A=\\begin{pmatrix}1&1\\\\1&1{,}0001\\end{pmatrix}$$

Tiene $\\|A\\|_\\infty=2{,}0001$ y $\\|A^{-1}\\|_\\infty=20001$, así que $\\kappa_\\infty(A)\\approx 4\\cdot 10^{4}$. Con $b=(2;\\,2{,}0001)$ la solución es $(1,1)$; cambiando $b$ a $(2;\\,2)$, pasa a ser $(2,0)$: una diezmilésima en los datos cambia la solución por completo.`,
  },
  {
    title: "Cuándo usarla",
    body: `Antes de fiarte de una solución numérica. Como regla orientativa, si $\\kappa\\approx 10^{k}$ se pueden perder unas $k$ cifras significativas. El determinante pequeño **no** es un buen indicador de mal condicionamiento; $\\kappa$ sí.`,
  },
]
