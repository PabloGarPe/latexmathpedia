import type { ToolSection } from "../registry.ts"

export const stabilityContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula la **constante de estabilidad** $K_n=\\sum|\\lambda_i|$ de Newton-Cotes, Gauss y Lobatto según el número de nodos, construye la **peor perturbación** posible de los datos y compara el error de cada fórmula.`,
  },
  {
    title: "Fórmulas",
    body: `El **error de la fórmula** existe aunque los datos sean exactos; el **error propagado** aparece porque en vez de $f(x_i)$ se usan $\\tilde f_i$ con $|f(x_i)-\\tilde f_i|\\le\\delta$:

$$|Q(f)-Q(\\tilde f)|\\le\\delta\\sum_i|\\lambda_i|=K_n\\,\\delta$$

y la cota se alcanza. Además

$$K_n=\\int_\\alpha^\\beta\\omega+2\\sum_{\\lambda_i<0}|\\lambda_i|$$

así que con pesos positivos (Gauss, Radau y Lobatto) $K_n$ no depende de $n$. En Newton-Cotes aparecen pesos negativos a partir de 9 nodos.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $[0,1]$ con $\\delta=10^{-3}$: Gauss propaga como mucho $10^{-3}$ con cualquier número de nodos. Newton-Cotes con 21 nodos tiene $K_{21}\\approx544$: tomando $f=1$ y $\\tilde f_i=1+\\delta\\,\\mathrm{sg}(\\lambda_i)$, la fórmula da $1{,}544$ en vez de $1$.

Tampoco converge: con [$f=1/(1+25x^2)$ en $[-1,1]$](/herramientas/estabilidad-de-cuadraturas?a=-1&b=1&f=1%2F%281%2B25x%5E2%29) su error es $0{,}25$, $0{,}61$ y $5{,}9$ con 9, 13 y 21 nodos, mientras que el de Gauss tiende a cero.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para entender por qué no se usan fórmulas de Newton-Cotes de grado alto aunque sean interpolatorias, y qué significa que una fórmula sea estable.`,
  },
]
