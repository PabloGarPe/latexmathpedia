import type { ToolSection } from "../registry.ts"

export const sampleSizeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `El **tamaño de muestra mínimo** para estimar una **media** o una **proporción** con un **margen de error** $E$ y un nivel de confianza dados: cuántos datos necesitas para que el intervalo de confianza no sea más ancho de $\\pm E$.

Introduce el margen de error, el nivel de confianza y la desviación típica (media) o la proporción esperada (proporción). Si la población es pequeña y conoces su tamaño $N$, la calculadora aplica además la **corrección por población finita**. Incluye una tabla con otros niveles de confianza para ver cuánto cuesta ganar seguridad.`,
  },
  {
    title: "Fórmulas",
    body: `Con $z=z_{1-\\alpha/2}$ el valor crítico de la normal:

$$n=\\left(\\frac{z\\,\\sigma}{E}\\right)^2\\quad\\text{(media)}\\qquad\\qquad n=\\frac{z^2\\,p\\,(1-p)}{E^2}\\quad\\text{(proporción)}$$

El resultado se **redondea siempre hacia arriba**. Si no tienes idea de $p$, usa $p=0{,}5$: es el valor que maximiza $p(1-p)$ y cubre el peor caso. Con una población finita de tamaño $N$:

$$n'=\\frac{n}{1+\\dfrac{n-1}{N}}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**Media.** Se quiere estimar un tiempo medio con error $E=2$ y confianza del $95\\,\\%$, sabiendo que $\\sigma\\approx 15$:

$$n=\\left(\\frac{1{,}959964\\cdot 15}{2}\\right)^2=216{,}08\\ \\Rightarrow\\ n=217$$

**Proporción.** Una encuesta con margen de error del $3\\,\\%$ al $95\\,\\%$ y sin información previa ($p=0{,}5$):

$$n=\\frac{1{,}959964^2\\cdot 0{,}25}{0{,}03^2}=1067{,}07\\ \\Rightarrow\\ n=1068$$

Si la población es de $N=5000$ personas, la corrección da $n'=\\dfrac{1067{,}07}{1+1066{,}07/5000}=879{,}54\\ \\Rightarrow\\ n'=880$.`,
  },
  {
    title: "Qué tener en cuenta",
    body: `El margen de error baja con $\\sqrt n$: para **reducirlo a la mitad hace falta cuadruplicar la muestra**. Subir el nivel de confianza del 95 % al 99 % exige alrededor de un 73 % más de datos.

Para la media necesitas una estimación previa de $\\sigma$ (un estudio piloto, datos anteriores); si te equivocas, el margen real será otro. El tamaño calculado es el de **respuestas válidas**: si esperas que no conteste parte de la muestra, súbelo. Una vez recogidos los datos, calcula el intervalo con el [intervalo de confianza de una media](/herramientas/intervalo-confianza-media) o el de una [proporción](/herramientas/intervalo-confianza-proporcion).`,
  },
]
