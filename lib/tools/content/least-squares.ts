import type { ToolSection } from "../registry.ts"

export const leastSquaresContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve en **mínimos cuadrados** un sistema $Ax=b$ sin solución: ecuaciones normales exactas, proyección de $b$, residuo, solución de **norma mínima** si hay infinitas, y la comparación en coma flotante entre las ecuaciones normales y $QR$.`,
  },
  {
    title: "Fórmulas",
    body: `Se busca $x$ que minimice $\\|b-Ax\\|_2$, es decir, $Ax$ es la proyección de $b$ sobre el espacio de columnas:

$$A^TA\\,x=A^Tb,\\qquad A^T(b-Ax)=0$$

Con $A=QR$ queda $Rx=Q^Tb$. La diferencia está en el condicionamiento: $\\kappa_2(A^TA)=\\kappa_2(A)^2$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Ajuste de una recta a los puntos $(1,1)$, $(2,2)$, $(3,2)$: las ecuaciones normales son $\\begin{pmatrix}3&6\\\\6&14\\end{pmatrix}x=\\begin{pmatrix}5\\\\11\\end{pmatrix}$, con $x=(2/3,\\ 1/2)$. La proyección es $(7/6,\\ 5/3,\\ 13/6)$ y el residuo $(-1/6,\\ 1/3,\\ -1/6)$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para ajustes de datos y sistemas con más ecuaciones que incógnitas. Con columnas casi dependientes, evita las ecuaciones normales. Para una recta de regresión con su inferencia, usa [regresión lineal](/herramientas/regresion-lineal).`,
  },
]
