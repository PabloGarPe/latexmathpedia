import type { ToolSection } from "../registry.ts"

export const meanIntervalContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Un **intervalo de confianza** para la media $\\mu$ de una población es un rango de valores, construido a partir de una muestra, que contiene a $\\mu$ con una confianza dada (la más habitual es el 95 %). No dice que $\\mu$ tenga un 95 % de probabilidades de estar dentro: dice que, si repitiéramos el muestreo muchas veces, el 95 % de los intervalos construidos así contendría a la media verdadera.

Esta calculadora parte de los datos resumidos de la muestra —media $\\bar x$, desviación típica y tamaño $n$— y devuelve el intervalo, el margen de error, el error típico y el valor crítico. Elige sola entre la **normal** (si conoces la desviación típica de la población) y la **t de Student** con $n-1$ grados de libertad (si usas la de la muestra), y dibuja la distribución con la zona central de probabilidad.`,
  },
  {
    title: "Fórmulas",
    body: `Con la desviación típica de la población $\\sigma$ conocida:

$$\\bar x\;\\pm\;z_{1-\\alpha/2}\\,\\frac{\\sigma}{\\sqrt n}$$

Con la desviación típica de la muestra $s$ (lo normal en la práctica), la t de Student con $n-1$ grados de libertad:

$$\\bar x\;\\pm\;t_{n-1;\\,1-\\alpha/2}\\,\\frac{s}{\\sqrt n}$$

donde $1-\\alpha$ es el nivel de confianza y $s=\\sqrt{\\dfrac{\\sum (x_i-\\bar x)^2}{n-1}}$. El sumando que sigue a $\\pm$ es el **margen de error**; $s/\\sqrt n$ es el **error típico** de la media. Para $n$ grande la t se parece tanto a la normal que el resultado casi no cambia.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Una muestra de $n=25$ estudiantes estudia de media $\\bar x=50$ horas al mes, con una desviación típica muestral $s=10$. Intervalo al 95 %:

$$\\alpha=0{,}05,\\qquad t_{24;\\,0{,}975}=2{,}0639,\\qquad \\frac{s}{\\sqrt n}=\\frac{10}{5}=2$$

$$\\text{margen}=2{,}0639\\cdot 2=4{,}1278\\ \\Rightarrow\\ \\bar x\\pm 4{,}1278=(45{,}8722;\\ 54{,}1278)$$

Si en cambio supiéramos que la desviación típica de la población es $\\sigma=10$, se usaría la normal: $z_{0{,}975}=1{,}96$, margen $3{,}9199$ e intervalo $(46{,}0801;\\ 53{,}9199)$, algo más estrecho porque la t paga la incertidumbre de estimar $\\sigma$.`,
  },
  {
    title: "Cómo se interpreta y qué lo cambia",
    body: `- **Más confianza, intervalo más ancho**: el del 99 % es más amplio que el del 95 %, que a su vez lo es más que el del 90 %.
- **Más datos, intervalo más estrecho**: el margen baja con $\\sqrt n$; para reducirlo a la mitad hace falta una muestra cuatro veces mayor.
- **Más dispersión, intervalo más ancho**: una $s$ grande da un margen grande.

Se supone una muestra aleatoria y una población normal; con $n\\ge 30$ el teorema central del límite permite aplicarlo aunque no lo sea. Si lo que tienes son los datos sin resumir, calcula antes $\\bar x$ y $s$ con la [calculadora de estadística descriptiva](/herramientas/estadistica-descriptiva).`,
  },
]
