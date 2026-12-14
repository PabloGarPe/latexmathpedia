import type { ToolSection } from "../registry.ts"

export const butcherContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Analiza un método de Runge-Kutta a partir de su **tabla de Butcher**: tipo, suma de filas, consistencia, **condiciones de orden** hasta 4, **función de estabilidad** $R(z)$, A-estabilidad y región de estabilidad.`,
  },
  {
    title: "Fórmulas",
    body: `Un método es consistente si $\\sum b_i=1$. Con $c_i=\\sum_ja_{ij}$, hay una condición por cada árbol:

$$\\sum b_ic_i=\\tfrac12,\\qquad\\sum b_ic_i^2=\\tfrac13,\\qquad\\sum b_ia_{ij}c_j=\\tfrac16,\\ \\dots$$

y $y'=\\lambda y$ da $y_{n+1}=R(h\\lambda)\\,y_n$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `- [Lobatto IIIC](/herramientas/tabla-de-butcher?metodo=lobatto3c): $R(z)=1/(1-z+z^2/2)$, A-estable y L-estable.
- [Gauss-Legendre de 2 etapas desde sus nodos](/herramientas/tabla-de-butcher?metodo=nodos): la colocación da $a_{11}=a_{22}=\\tfrac14$ y orden 4.
- [Sin la suma de filas](/herramientas/tabla-de-butcher?metodo=sinfilas) las condiciones solo valen para problemas autónomos.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar el orden y la estabilidad de una tabla antes de usarla. Para aplicarla a una ecuación, usa [Runge-Kutta paso a paso](/herramientas/runge-kutta-paso-a-paso).`,
  },
]
