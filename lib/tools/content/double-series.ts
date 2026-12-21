import type { ToolSection } from "../registry.ts"

export const doubleSeriesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Suma una serie doble $\\sum_{n,m}a_{n,m}$ de cuatro maneras (por cuadrados, por filas, por columnas y por diagonales) y estudia $\\sum|a_{n,m}|$ para saber si se puede reordenar. Trae el contraejemplo clásico en el que filas y columnas dan resultados distintos. Un tercer modo enumera $\\mathbb N\\times\\mathbb N$ por diagonales: da el lugar de cada par y el par de cada lugar.`,
  },
  {
    title: "Cómo funciona",
    body: `- Si $a_{n,m}\\ge 0$, todas las maneras de sumar dan lo mismo, aunque sea $\\infty$.
- Si $\\sum|a_{n,m}|<\\infty$, la serie converge absolutamente y también se puede sumar en cualquier orden.
- Sin convergencia absoluta no hay garantía.

Es el teorema de Fubini y Tonelli para la medida de contar. Los límites se estiman a partir de sumas de hasta $400\\times 400$ términos.

La enumeración diagonal es la biyección
$$(i,j)\\longmapsto\\frac{(i+j-2)(i+j-1)}2+i,$$
que cuenta los pares de las diagonales anteriores y luego el lugar dentro de la suya.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $a_{n,m}=1$ si $m=n$, $-1$ si $m=n+1$ y $0$ en otro caso.

- Cada **fila** tiene un 1 y un $-1$: suma 0. Sumando las filas, 0.
- La primera **columna** solo tiene un 1; las demás, un 1 y un $-1$. Sumando las columnas, $1+0+0+\\cdots=1$.

Los resultados no coinciden, y $\\sum|a_{n,m}|=\\infty$.

En la enumeración, el par $(3,2)$ está en la diagonal 4, después de $1+2+3=6$ pares, y es el tercero de la suya: lugar $6+3=9$. Al revés, el lugar 8 lo ocupa $(2,3)$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Análisis III**, en el repaso de series y numerabilidad, y otra vez al llegar a Fubini, porque es el mismo teorema con sumas. La biyección $\\mathbb N\\times\\mathbb N\\to\\mathbb N$ es la que demuestra que una unión numerable de conjuntos numerables es numerable, y también se usa para probar que la medida exterior es σ-subaditiva.`,
  },
]
