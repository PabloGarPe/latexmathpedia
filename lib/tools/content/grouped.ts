import type { ToolSection } from "../registry.ts"

export const groupedContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La **tabla de frecuencias** de datos agrupados en intervalos (frecuencias absolutas $n_i$ y relativas $f_i$, acumuladas $N_i$ y $F_i$, marcas de clase) y las medidas de posición y dispersión que se obtienen de ella: **media**, **mediana**, **moda**, cuartiles, varianza, cuasivarianza y coeficiente de variación, con la **ojiva** dibujada.`,
  },
  {
    title: "Fórmulas",
    body: `Con marcas de clase $x_i=\\frac{L_{i}+L_{i+1}}{2}$ y $n=\\sum n_i$: $\\bar x=\\dfrac1n\\sum n_ix_i$ y $s^2=\\dfrac1n\\sum n_i(x_i-\\bar x)^2$. El cuantil de orden $p$ se busca en el primer intervalo con $N_i\\ge pn$ y se interpola: $Q_p=L_i+\\dfrac{pn-N_{i-1}}{n_i}\\,c_i$ (la mediana es $p=\\tfrac12$). La moda es $L_i+\\dfrac{d_1}{d_1+d_2}c_i$, con $d_1$ y $d_2$ las diferencias de la altura $n_i/c_i$ con las clases vecinas; con amplitudes distintas se usan las alturas, no las frecuencias.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con los intervalos $[0,10)$, $[10,20)$, $[20,30)$ y $[30,40)$ de frecuencias 5, 12, 8 y 5 ($n=30$): $\\bar x=580/30\\approx19{,}33$, la mediana es $10+\\frac{15-5}{12}\\cdot10\\approx18{,}33$ y la moda $10+\\frac{7}{7+4}\\cdot10\\approx16{,}36$.`,
  },
]
