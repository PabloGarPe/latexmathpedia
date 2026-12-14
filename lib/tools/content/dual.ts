import type { ToolSection } from "../registry.ts"

export const dualContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Escribe el **problema dual** de un programa lineal, lo resuelve con el símplex y comprueba la **dualidad fuerte** (los dos problemas tienen el mismo valor óptimo) y las **holguras complementarias**. Acepta restricciones $\\le$, $\\ge$ y $=$, y maximizar o minimizar, y te dice el **signo de cada variable dual** ($\\ge 0$, $\\le 0$ o libre) según el tipo de restricción.

Trabaja con fracciones exactas, así que las soluciones del primal y del dual y los productos de las holguras salen sin redondeos.`,
  },
  {
    title: "Cómo se construye el dual",
    body: `Con las variables del primal $x_j\\ge 0$, cada **restricción** del primal da una **variable** del dual y cada **variable** del primal da una **restricción** del dual:

| Primal (máx) | Dual (mín) |
| --- | --- |
| Restricción $\\le$ | Variable $y_i\\ge 0$ |
| Restricción $\\ge$ | Variable $y_i\\le 0$ |
| Restricción $=$ | Variable $y_i$ libre |
| Variable $x_j\\ge 0$ | Restricción $\\sum_i a_{ij}y_i\\ge c_j$ |

Los coeficientes de la función objetivo del dual son los términos independientes $b_i$ del primal, y los términos independientes del dual son los costes $c_j$. Si el primal **minimiza**, el dual **maximiza**, las restricciones del dual son $\\le$ y los signos se invierten: $\\ge$ da $y_i\\ge 0$ y $\\le$ da $y_i\\le 0$. El dual del dual es el primal.

Para resolver el dual con el símplex, las variables $y_i\\le 0$ se sustituyen por $y_i=-y_i'$ y las libres por $y_i=y_i^+-y_i^-$, con todas las nuevas $\\ge 0$.`,
  },
  {
    title: "Teoremas de dualidad",
    body: `- **Dualidad débil.** Cualquier solución factible del primal (máx) da un valor $\\le$ que cualquier solución factible del dual (mín).
- **Dualidad fuerte.** Si uno de los dos tiene óptimo, el otro también y los valores coinciden: $c^Tx^*=b^Ty^*$.
- Si el primal es **no acotado**, el dual es **infactible**; si el primal es infactible, el dual es infactible o no acotado.
- **Holguras complementarias.** Dos soluciones factibles son óptimas si y solo si $y_i^*\\,(b_i-a_i x^*)=0$ para cada restricción y $x_j^*\\,(\\sum_i a_{ij}y_i^*-c_j)=0$ para cada variable: una variable positiva obliga a que su restricción asociada esté activa.

Las variables duales son los **precios sombra**: $y_i^*$ es cuánto mejora el óptimo por cada unidad más de $b_i$ (mientras la base no cambie).`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Primal: máx $z=3x_1+5x_2$ con $x_1\\le 4$, $2x_2\\le 12$ y $3x_1+2x_2\\le 18$. Es una fábrica con tres recursos, y el óptimo es $x^*=(2,6)$ con $z^*=36$.

El **dual** tiene una variable por recurso: mín $w=4y_1+12y_2+18y_3$ con $y_1+3y_3\\ge 3$ y $2y_2+2y_3\\ge 5$, todas $y_i\\ge 0$. Su solución es $y^*=(0,\\,3/2,\\,1)$ con $w^*=12\\cdot\\tfrac32+18\\cdot 1=36$: **el mismo valor**.

Holguras complementarias: la primera restricción del primal no se agota ($x_1=2<4$, holgura $2$), y por eso $y_1^*=0$. En cambio $x_1^*>0$ y $x_2^*>0$, así que las dos restricciones del dual se cumplen con igualdad. Los precios sombra dicen que cada unidad más del segundo recurso mejora $z$ en $3/2$ y cada unidad más del tercero, en $1$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para pasar de un programa a su dual sin equivocarte con los signos (es el error más frecuente en los exámenes), para **interpretar económicamente** la solución con los precios sombra y para ver que la **dualidad fuerte** se cumple. Complementa al [método símplex](/herramientas/metodo-simplex), donde las variables duales aparecen como costes reducidos de las variables de holgura, y al [método gráfico](/herramientas/metodo-grafico-programacion-lineal).`,
  },
]
