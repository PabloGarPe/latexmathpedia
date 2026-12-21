import type { ToolSection } from "../registry.ts"

export const simpleFunctionsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Construye la función simple $s_n$ que aproxima por debajo a una función $f\\ge 0$ en un intervalo, la dibuja junto a $f$, lista los conjuntos en los que toma cada valor con su medida, y compara $\\int s_n$ con $\\int f$ para $n=1,\\dots,7$. También da las sumas de Darboux para ver la diferencia entre las dos maneras de integrar. Si $f$ cambia de signo, se trabaja con $f^+$ y $f^-$ por separado.`,
  },
  {
    title: "Cómo funciona",
    body: `Riemann parte el eje de salida. Lebesgue parte el de **llegada**: para cada $n$ se consideran las franjas de altura $1/2^n$ hasta la altura $n$,
$$E_{n,i}=\\left\\{\\tfrac{i-1}{2^n}\\le f<\\tfrac{i}{2^n}\\right\\},\\quad i=1,\\dots,n2^n,\\qquad E_n=\\{f\\ge n\\},$$
y se define
$$s_n=\\sum_{i=1}^{n2^n}\\frac{i-1}{2^n}\\,\\chi_{E_{n,i}}+n\\,\\chi_{E_n}.$$

La sucesión es creciente y converge a $f$ en todo punto. Donde $f<n$, el error es menor que $1/2^n$, así que si $f$ está acotada la convergencia es uniforme. Por el teorema de la convergencia monótona, $\\int s_n\\to\\int f$.

La herramienta localiza dónde cruza $f$ cada altura y suma las longitudes.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $f(x)=x^2$ en $[0,1]$ y $n=1$. Las franjas son $[0,\\tfrac12)$ y $[\\tfrac12,1)$. Como $x^2\\ge\\tfrac12$ a partir de $x=\\tfrac1{\\sqrt2}$,
$$s_1=\\tfrac12\\,\\chi_{[1/\\sqrt2,\\,1]},\\qquad \\int s_1\\,dm=\\tfrac12\\left(1-\\tfrac1{\\sqrt2}\\right)\\approx 0{,}146447.$$

Con $n=2$ hay cuatro franjas de altura $\\tfrac14$ y la integral sube a $\\tfrac14\\left(3-\\tfrac12-\\tfrac1{\\sqrt2}-\\tfrac{\\sqrt3}2\\right)\\approx 0{,}231717$. El límite es $\\int_0^1 x^2\\,dx=\\tfrac13$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Análisis III**, para entender la definición de la integral de Lebesgue y la aproximación por funciones simples. Prueba con $1/\\sqrt x$ en $[0,1]$: no está acotada, sus sumas superiores de Darboux son infinitas, y aun así las $\\int s_n$ crecen hacia 2. La función de Dirichlet $\\chi_{\\mathbb Q}$ no se puede escribir aquí, pero el método la resuelve al momento: ya es simple, y $\\int\\chi_{\\mathbb Q}\\,dm=m(\\mathbb Q)=0$ aunque no sea integrable Riemann.`,
  },
]
