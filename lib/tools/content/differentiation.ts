import type { ToolSection } from "../registry.ts"

export const differentiationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Aproxima $f'(x)$ y $f''(x)$ con fórmulas de **diferencias finitas** progresivas, regresivas y centradas de 2, 3 y 5 puntos, compara cada una con la derivada exacta y dibuja el **error frente a $h$** en escala logarítmica para ver la $h$ óptima.`,
  },
  {
    title: "Fórmulas",
    body: `$$f'(x)\\approx\\frac{f(x+h)-f(x)}{h},\\qquad f'(x)\\approx\\frac{f(x+h)-f(x-h)}{2h},\\qquad f''(x)\\approx\\frac{f(x+h)-2f(x)+f(x-h)}{h^2}$$

El error tiene dos partes: el de **truncamiento**, $O(h^p)$, que baja al reducir $h$, y el de **redondeo**, del orden de $\\varepsilon/h^d$ (con $d$ el orden de la derivada), que sube. El total es mínimo cuando $h\\sim\\varepsilon^{1/(p+d)}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $f(x)=e^x$ en $x=1$ con $h=0{,}1$, donde $f'(1)=2{,}718282$:

- Progresiva de 2 puntos: $2{,}858842$.
- Centrada de 3 puntos: $2{,}722815$.
- Centrada de 5 puntos: $2{,}718273$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando solo conoces valores de la función o la derivada es difícil de escribir. Usa fórmulas centradas si puedes evaluar a los dos lados, y no tomes $h$ tan pequeña como quieras: a partir de cierto punto el resultado empeora.`,
  },
]
