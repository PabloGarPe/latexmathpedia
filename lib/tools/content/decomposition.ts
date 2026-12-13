import type { ToolSection } from "../registry.ts"

export const decompositionContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Factoriza una matriz en **LU** con pivoteo parcial, **Cholesky** o **QR**, y muestra los factores. Son las descomposiciones básicas para resolver sistemas y problemas de mínimos cuadrados en Análisis Numérico Matricial.`,
  },
  {
    title: "Fórmulas",
    body: `- **LU:** $PA=LU$, con $L$ triangular inferior con unos en la diagonal, $U$ triangular superior y $P$ la permutación de filas.
- **Cholesky:** $A=LL^{T}$, solo si $A$ es simétrica definida positiva.
- **QR:** $A=QR$, con $Q^{T}Q=I$ y $R$ triangular superior. Vale para matrices rectangulares con $m\\ge n$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Cholesky de una matriz simétrica definida positiva:

$$\\begin{pmatrix}4&12&-16\\\\12&37&-43\\\\-16&-43&98\\end{pmatrix}=LL^{T},\\qquad L=\\begin{pmatrix}2&0&0\\\\6&1&0\\\\-8&5&3\\end{pmatrix}$$

La primera columna es $\\sqrt 4=2$, $12/2=6$ y $-16/2=-8$; el resto se obtiene columna a columna.`,
  },
  {
    title: "Resolver un sistema con LU",
    body: `Con $PA=LU$, el sistema $Ax=b$ se resuelve en dos pasos triangulares, sustituyendo hacia delante y hacia atrás:

$$Ax=b\\iff Ly=Pb,\\ Ux=y\\qquad\\det A=(-1)^{s}\\prod u_{ii}$$

donde $s$ es el número de intercambios de filas. Si algún $u_{ii}$ es cero, $A$ es singular.`,
  },
  {
    title: "Cuándo usarla",
    body: `**LU** para resolver varios sistemas con la misma matriz. **Cholesky** cuando $A$ es simétrica definida positiva: cuesta la mitad y no necesita pivotar. **QR** para mínimos cuadrados, porque no empeora el condicionamiento como las ecuaciones normales.`,
  },
]
