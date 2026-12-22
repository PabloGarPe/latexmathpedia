import type { ToolSection } from "../registry.ts"

export const bilinearContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Diagonaliza por **congruencia** una forma bilineal simétrica (o su forma cuadrática) con el **método de Lagrange** —completar cuadrados— sobre $\\mathbb{Q}$ exacto: da una matriz regular $P$ con $P^{T}AP=D$ diagonal, la **signatura** $(p,q)$ y la **clasificación** (definida positiva o negativa, semidefinida, indefinida).`,
  },
  {
    title: "Método",
    body: `Si el elemento diagonal $a_{kk}\\ne0$ se usa de pivote y se anulan los de su fila y columna con las mismas operaciones por filas y por columnas. Si $a_{kk}=0$ se intercambia con otro índice de diagonal no nula, y si toda la diagonal restante es nula pero $a_{kj}\\ne0$ se suma la columna $j$ a la $k$ (y la fila), con lo que el pivote pasa a valer $2a_{kj}$. La **ley de inercia de Sylvester** garantiza que el número de elementos positivos, negativos y nulos de $D$ no depende de las operaciones elegidas.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$A=\\begin{pmatrix}1&2\\\\2&1\\end{pmatrix}$ corresponde a $q=x_1^2+4x_1x_2+x_2^2=(x_1+2x_2)^2-3x_2^2$: la signatura es $(1,1)$ y la forma es **indefinida**. En cambio $\\begin{pmatrix}2&1\\\\1&2\\end{pmatrix}$ es definida positiva.`,
  },
]
