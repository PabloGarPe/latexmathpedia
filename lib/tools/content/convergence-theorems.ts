import type { ToolSection } from "../registry.ts"

export const convergenceTheoremsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dada una sucesión de funciones $f_n$ y su límite puntual $f$, compara $\\lim\\int f_n$ con $\\int f$ y revisa las hipótesis que permiten intercambiarlos: convergencia uniforme, monotonía y dominación por una función sumable. Dibuja las primeras $f_n$ y da tablas con $\\int f_n$, $\\sup|f_n-f|$ y la integral de la envolvente $\\max\\{|f_1|,\\dots,|f_N|\\}$.

Cada función se escribe por tramos, uno por línea: \`de 1/n a 2/n: n\`. Los extremos pueden depender de $n$ o ser \`inf\`, y fuera de los tramos la función vale 0.`,
  },
  {
    title: "Cómo funciona",
    body: `- **Convergencia monótona.** Si $0\\le f_1\\le f_2\\le\\cdots$, entonces $\\int\\lim f_n=\\lim\\int f_n$, sea finito o infinito.
- **Convergencia dominada.** Si $|f_n|\\le g$ para todo $n$ con $g\\in L_1$ y $f_n\\to f$ en casi todo punto, entonces $\\int f_n\\to\\int f$.
- **Lema de Fatou.** Si $f_n\\ge 0$, entonces $\\int\\liminf f_n\\le\\liminf\\int f_n$.

La mejor candidata a dominar es $g=\\sup_n|f_n|$. La herramienta calcula la integral de $g_N=\\max_{n\\le N}|f_n|$ y mira si se estabiliza o sigue creciendo. Un contraejemplo a la monotonía es una prueba; lo demás se obtiene probando muchos puntos y valores de $n$, y por eso el texto dice «parece».`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $f_n=n\\,\\chi_{[1/n,\\,2/n]}$. Para cada $x>0$ fijo, $f_n(x)=0$ en cuanto $\\tfrac2n<x$, así que $f_n\\to 0$. Pero
$$\\int f_n\\,dm=n\\cdot\\tfrac1n=1\\quad\\text{para todo }n,$$
y el límite de las integrales es 1, no 0. No es creciente, y tampoco está dominada: la envolvente $\\sup_n f_n$ vale al menos $\\tfrac1x$ cerca de 0, y $\\int_0^1\\tfrac{dx}x=\\infty$. En Fatou la desigualdad es estricta, $0<1$.

En cambio, $f_n(x)=\\left(1+\\tfrac xn\\right)^{-n}$ en $[0,1]$ está dominada por la constante 1, y $\\int f_n\\to\\int_0^1 e^{-x}dx=1-\\tfrac1e$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Análisis III**, para decidir qué teorema aplicar en un ejercicio de límites bajo el signo integral y para coleccionar contraejemplos. Fíjate en $\\tfrac1n\\chi_{[0,n]}$: converge **uniformemente** a 0 y las integrales valen siempre 1. En un conjunto de medida infinita, la convergencia uniforme no basta. Las hipótesis de los teoremas son suficientes, no necesarias.`,
  },
]
