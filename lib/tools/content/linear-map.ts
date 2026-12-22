import type { ToolSection } from "../registry.ts"

export const linearMapContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dada la matriz $A$ de una aplicación lineal $f(x)=Ax$ de $\\mathbb{R}^n$ en $\\mathbb{R}^m$, calcula una base de su **núcleo** $\\ker f$ y de su **imagen** $\\operatorname{Im} f$, el **rango** y la **nulidad**, las ecuaciones implícitas de la imagen, si $f$ es **inyectiva**, **sobreyectiva** o un **isomorfismo**, y la **antiimagen** $f^{-1}(b)$ de un vector.`,
  },
  {
    title: "Resultados",
    body: `El núcleo es el conjunto de soluciones de $Ax=0$; la imagen está generada por las columnas de $A$. El **teorema de la dimensión** dice $\\dim\\ker f+\\dim\\operatorname{Im}f=n$. $f$ es inyectiva si y solo si $\\ker f=\\{0\\}$ y sobreyectiva si y solo si $\\operatorname{rg}A=m$. La antiimagen de $b$ es vacía si $b\\notin\\operatorname{Im}f$, y si no es $x_0+\\ker f$ con $x_0$ una solución particular.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $A=\\begin{pmatrix}1&2&3&4\\\\2&4&6&8\\\\0&1&1&1\\end{pmatrix}$ el rango es 2 y la nulidad $4-2=2$; no es inyectiva ni sobreyectiva (la imagen es un plano de $\\mathbb{R}^3$).`,
  },
]
