import type { ToolSection } from "../registry.ts"

export const algorithmCostContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Cuenta las operaciones (sumas, productos, divisiones y raíces) de los algoritmos del tema 6 de Análisis Numérico Matricial **ejecutándolos de verdad** para un $n$ pequeño: el determinante por menores, la eliminación de Gauss (LU), $LDL^{T}$, Cholesky, la QR por Gram-Schmidt, las sustituciones y el producto de matrices. Compara el recuento con la fórmula exacta y con el término principal, y estima el tiempo para un $n$ y una velocidad en GFLOPS.`,
  },
  {
    title: "Fórmulas",
    body: `$$\\text{LU}\\sim\\tfrac23n^3,\\qquad LDL^{T}\\sim\\text{Cholesky}\\sim\\tfrac13n^3,\\qquad \\text{QR}\\sim2mn^2,\\qquad \\text{sustituciones}\\sim n^2$$

El determinante por menores cumple $T(1)=0$ y $T(n)=n\\,T(n-1)+2n-1$ (a cada uno de los $n$ términos de la primera fila le corresponde un determinante de orden $n-1$, un producto y una suma), de donde

$$T(n)=n!\\sum_{k=2}^{n}\\frac{2k-1}{k!}\\sim e\\cdot n!$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $n=20$, el determinante por menores hace $T(20)\\approx6{,}6\\cdot10^{18}$ operaciones: a $10$ GFLOPS son unos **21 años**. La eliminación de Gauss hace $\\tfrac23\\cdot20^3\\approx5\\,300$ operaciones, es decir, una fracción de milisegundo. Por eso no se calcula un determinante por cofactores ni se resuelve un sistema con la regla de Cramer cuando $n$ crece.

Para $n=2$ el determinante cuesta $T(2)=3$ operaciones ($ad-bc$) y para $n=3$, $T(3)=14$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar a mano un coste: la herramienta da el número exacto de operaciones del algoritmo tal como está escrito, y el término principal es lo que aparece en la tabla de eficiencia de los apuntes. La QR de una matriz de $m\\times n$ cuesta $2mn^2$ y solo es $2n^3$ si es cuadrada. Las operaciones no son tiempo real (la memoria y el paralelismo cuentan), pero ordenan bien los algoritmos.`,
  },
]
