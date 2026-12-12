import type { ToolSection } from "../registry.ts"

export const descriptiveContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Pega una lista de datos y la calculadora resume la muestra con las medidas habituales de la estadística descriptiva: **posición** (media, mediana, moda, cuartiles, mínimo y máximo), **dispersión** (rango, rango intercuartílico, varianza y desviación típica, poblacional y muestral) y el **coeficiente de variación**. También muestra los datos ordenados y los pasos del cálculo de la media y la varianza.

Los datos se separan con espacios, saltos de línea o punto y coma, y los decimales pueden llevar coma o punto: \`4,5 3 7,25\`.`,
  },
  {
    title: "Fórmulas",
    body: `Con $n$ datos $x_1,\\dots,x_n$:

$$\\bar{x}=\\frac{1}{n}\\sum_{i=1}^{n}x_i,\\qquad \\sigma^{2}=\\frac{1}{n}\\sum_{i=1}^{n}(x_i-\\bar{x})^{2},\\qquad s^{2}=\\frac{1}{n-1}\\sum_{i=1}^{n}(x_i-\\bar{x})^{2}$$

$\\sigma^2$ es la varianza **poblacional** (cuando los datos son toda la población) y $s^2$ la **muestral** o cuasivarianza (cuando son una muestra y se quiere estimar la de la población). Las desviaciones típicas son sus raíces cuadradas. El coeficiente de variación es $CV=\\sigma/|\\bar{x}|$.

La **mediana** es el valor central de los datos ordenados (la media de los dos centrales si $n$ es par). Los cuartiles se calculan por interpolación lineal entre datos ordenados (método 7 de R, el mismo que la función \`CUARTIL.INC\` de Excel).`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Datos: $4,\\ 8,\\ 6,\\ 5,\\ 3,\\ 7,\\ 9,\\ 5$ (con $n=8$ datos).

Ordenados: $3,\\ 4,\\ 5,\\ 5,\\ 6,\\ 7,\\ 8,\\ 9$. La suma es $47$, así que $\\bar{x}=47/8=5{,}875$. La mediana es la media de los dos centrales, $(5+6)/2=5{,}5$, y la moda es $5$ (aparece dos veces).

La suma de cuadrados $\\sum(x_i-\\bar{x})^2=28{,}875$ da $\\sigma^2=28{,}875/8=3{,}609375$ y $s^2=28{,}875/7=4{,}125$, es decir, $s=2{,}031$. Los cuartiles son $Q_1=4{,}75$ y $Q_3=7{,}25$, con rango intercuartílico $2{,}5$.`,
  },
  {
    title: "Qué varianza usar",
    body: `Si los datos son **todos** los individuos que te interesan (las notas de tus 8 compañeros de grupo y nada más), usa la poblacional. Si son una **muestra** de algo mayor y quieres estimar la dispersión de ese conjunto, usa la muestral: dividir entre $n-1$ corrige que la media de la muestra queda más cerca de los datos que la media real. En los ejercicios de inferencia estadística lo habitual es $s^2$.`,
  },
]
