import type { ToolSection } from "../registry.ts"

export const goodnessOfFitContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `El contraste **$\\chi^2$ de bondad de ajuste** comprueba si unas frecuencias observadas son compatibles con un modelo: proporciones dadas, un dado equilibrado o una distribución concreta. Muestra las frecuencias esperadas, la aportación de cada categoría, el p-valor y la decisión.`,
  },
  {
    title: "Fórmulas",
    body: `Con $k$ categorías, $N$ observaciones y probabilidades teóricas $p_i$:

$$E_i=N\\,p_i,\\qquad \\chi^2=\\sum_{i=1}^{k}\\frac{(O_i-E_i)^2}{E_i}\\sim\\chi^2_{k-1-m}$$

donde $m$ es el número de parámetros del modelo estimados con los propios datos (por ejemplo, $m=1$ si $\\lambda$ de una Poisson sale de la media muestral). Siempre se rechaza por la cola derecha.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Mendel obtuvo 315, 108, 101 y 32 guisantes de cuatro fenotipos; la genética predice la proporción $9:3:3:1$. Con $N=556$, las esperadas son $312{,}75$, $104{,}25$, $104{,}25$ y $34{,}75$.

$$\\chi^2=0{,}470024,\\qquad \\nu=3,\\qquad \\chi^2_{3;\\,0{,}95}=7{,}81473$$

El p-valor es $0{,}925426$: **no se rechaza** el modelo, los datos encajan muy bien.`,
  },
  {
    title: "Cuándo usarla",
    body: `Con datos de **recuentos** por categorías (no porcentajes ni medias). Para que la aproximación valga, las frecuencias esperadas deberían ser al menos 5: si no, agrupa categorías. Para ver si dos variables están relacionadas, usa el contraste de independencia.`,
  },
]
