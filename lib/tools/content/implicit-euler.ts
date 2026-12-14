import type { ToolSection } from "../registry.ts"

export const implicitEulerContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve $y'=f(t,y)$ con **Euler implícito**, muestra la **iteración de punto fijo** que hay que hacer en cada paso y la compara con Euler explícito.`,
  },
  {
    title: "Fórmulas",
    body: `$$y_{n+1}=y_n+h\\,f(t_{n+1},y_{n+1})$$

$y_{n+1}$ es un punto fijo de $F_n(z)=y_n+hf(t_{n+1},z)$. Si $f$ es lipschitziana en $y$ con constante $L$ y $hL<1$, $F_n$ es contractiva y el método está bien definido. La condición es suficiente, no necesaria.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `- En $y'=-y$ el paso es $y_{n+1}=y_n/(1+h)$, definido para todo $h>0$.
- [Con $h=2$](/herramientas/euler-implicito-punto-fijo?f=-y&fin=4&n=2) la iteración de punto fijo diverge, pero la solución existe y Newton la encuentra: $y_1=1/3$.
- [En $y'=y$](/herramientas/euler-implicito-punto-fijo?f=y&fin=1&n=4) sale $y_{n+1}=y_n/(1-h)$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En problemas rígidos, donde Euler explícito exige pasos diminutos: compruébalo en [estabilidad en sistemas](/herramientas/sistemas-stiff-y-estabilidad).`,
  },
]
