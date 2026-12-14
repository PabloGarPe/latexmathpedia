import type { ToolSection } from "../registry.ts"

export const stabilityContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Compara la **constante de estabilidad** $\\sum|w_i|$ de Newton-Cotes, Gauss y Lobatto según el número de nodos y hace un experimento: añade **ruido** a los valores de $f$ y mide cuánto llega al resultado.`,
  },
  {
    title: "Fórmulas",
    body: `Si en lugar de $f(x_i)$ se usan $f(x_i)+e_i$ con $|e_i|\\le\\varepsilon$,

$$\\Big|\\sum_iw_ie_i\\Big|\\le\\varepsilon\\sum_i|w_i|$$

Como la fórmula integra las constantes, $\\sum w_i=b-a$. Si todos los pesos son positivos, como en Gauss, Radau y Lobatto, la constante vale $b-a$, el mínimo. Con Newton-Cotes aparecen pesos negativos y $\\sum|w_i|$ crece sin cota.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $[-1,1]$, Newton-Cotes cerrada con 9 nodos tiene $\\sum|w_i|=13714/4725\\approx2{,}90$; con 11, $\\approx6{,}13$; con 21, más de $1000$. Gauss con 21 nodos sigue en $2$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para entender por qué no se construyen fórmulas de Newton-Cotes de grado alto aunque sean interpolatorias, y qué significa que una fórmula sea estable.`,
  },
]
