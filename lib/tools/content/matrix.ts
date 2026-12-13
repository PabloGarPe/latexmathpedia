import type { ToolSection } from "../registry.ts"

export const matrixContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula el **determinante**, la **inversa** o el **rango** de una matriz con fracciones exactas, sin redondeos, y enseña cada operación por filas. Admite enteros, fracciones (\`1/3\`) y decimales, hasta $8\\times 8$.`,
  },
  {
    title: "Fórmulas",
    body: `El determinante se obtiene triangulando: sumar a una fila un múltiplo de otra no lo cambia, intercambiar dos filas le cambia el signo y, ya triangular,

$$\\det A=(-1)^{s}\\prod_{i=1}^{n}u_{ii}$$

con $s$ el número de intercambios. La inversa sale de aplicar Gauss-Jordan a $(A\\mid I)$ hasta llegar a $(I\\mid A^{-1})$, y existe si y solo si $\\det A\\ne 0$. El rango es el número de pivotes de la forma escalonada.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$$A=\\begin{pmatrix}2&1&1\\\\4&-6&0\\\\-2&7&2\\end{pmatrix}$$

Triangulando queda una diagonal $2,\\,-8,\\,1$ sin intercambios, así que $\\det A=-16$. Como no es cero, tiene inversa:

$$A^{-1}=\\begin{pmatrix}3/4&-5/16&-3/8\\\\1/2&-3/8&-1/4\\\\-1&1&1\\end{pmatrix}$$`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar ejercicios de álgebra lineal paso a paso. El método de Gauss es mucho más eficiente que desarrollar por adjuntos: para $n=8$ son unos cientos de operaciones frente a decenas de miles.`,
  },
]
