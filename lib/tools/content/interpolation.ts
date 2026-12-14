import type { ToolSection } from "../registry.ts"

export const interpolationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Construye el **polinomio interpolador** de unos puntos (formas de Newton y de Lagrange, con coeficientes exactos), la tabla de **diferencias divididas** y el **spline cúbico natural**, los evalúa en el punto que quieras y los dibuja juntos.`,
  },
  {
    title: "Fórmulas",
    body: `Forma de Newton:

$$P(x)=f[x_0]+f[x_0,x_1](x-x_0)+\\dots+f[x_0,\\dots,x_n]\\prod_{i<n}(x-x_i)$$

Forma de Lagrange: $P(x)=\\sum_i y_iL_i(x)$, con $L_i(x)=\\prod_{j\\ne i}\\dfrac{x-x_j}{x_i-x_j}$.

El **spline natural** es un polinomio de grado 3 en cada tramo, con derivadas primera y segunda continuas y $S''=0$ en los extremos.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para los puntos $(0,1)$, $(1,2)$, $(2,0)$ y $(3,5)$ las diferencias divididas de la primera fila son $1$, $1$, $-\\tfrac32$ y $\\tfrac53$, y

$$P(x)=\\tfrac53x^3-\\tfrac{13}{2}x^2+\\tfrac{35}{6}x+1$$

En $x=1{,}5$ vale $0{,}75$. El spline natural pasa por los mismos puntos pero oscila menos.`,
  },
  {
    title: "Neville, Hermite y nodos de Chebyshev",
    body: `La tabla de **Neville** calcula $P(x_0)$ combinando interpoladores de grado menor:

$$P_{i..j}(x)=\\frac{(x-x_i)P_{i+1..j}(x)-(x-x_j)P_{i..j-1}(x)}{x_j-x_i}$$

En **Hermite** cada nodo con derivada se repite en las diferencias divididas, con $f[x_i,x_i]=f'(x_i)$. Y para elegir nodos en $[a,b]$, los de **Chebyshev** minimizan $\\max|\\omega(x)|$: con $f(x)=1/(1+25x^2)$ los nodos equiespaciados oscilan cerca de los extremos (fenómeno de Runge) y los de Chebyshev no.`,
  },
  {
    title: "Cuándo usarla",
    body: `El polinomio va bien con pocos puntos. Con muchos nodos equiespaciados puede oscilar violentamente en los extremos (fenómeno de Runge): ahí son mejores los splines. Fuera del intervalo de los datos, ninguno de los dos es fiable.`,
  },
]
