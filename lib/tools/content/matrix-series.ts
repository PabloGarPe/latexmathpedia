import type { ToolSection } from "../registry.ts"

export const matrixSeriesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Las sucesiones y series de matrices del tema 4 de Análisis Numérico Matricial. Las potencias $A^k$ con la tabla y el gráfico de $\\|A^k\\|$ frente a $\\rho(A)^k$ y las **condiciones equivalentes de $A^k\\to0$**; sucesiones $A_k$ con entradas dadas en función de $k$ y su límite; la **serie de Neumann** $\\sum A^k=(I-A)^{-1}$ con su cota de error y el número de términos necesarios; y $f(A)=\\sum a_kA^k$ para $e^z$, $\\operatorname{sen}z$, $\\cos z$, $1/(1-z)$ y $\\ln(1+z)$.`,
  },
  {
    title: "Fórmulas",
    body: `$$A^k\\to0\\iff\\rho(A)<1\\iff\\exists\\,\\|\\cdot\\|\\text{ inducida con }\\|A\\|<1\\iff A^kv\\to0\\ \\forall v$$

$$\\sum_{k\\ge0}A^k=(I-A)^{-1}\\ \\text{si }\\rho(A)<1,\\qquad \\Big\\|(I-A)^{-1}-\\sum_{k=0}^{p}A^k\\Big\\|\\le\\frac{\\|A\\|^{p+1}}{1-\\|A\\|}$$

$$f(z)=\\sum a_kz^k\\text{ con radio }r\\ \\Longrightarrow\\ f(A)=\\sum a_kA^k\\ \\text{converge si }\\rho(A)<r$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$A=\\begin{pmatrix}0{,}5&10\\\\0&0{,}5\\end{pmatrix}$ tiene $\\rho(A)=0{,}5<1$, así que $A^k\\to0$, pero $\\|A\\|_\\infty=10{,}5>1$ (y también la norma 1, la 2 y la de Frobenius): $A^k=\\begin{pmatrix}0{,}5^k&20k\\cdot0{,}5^k\\\\0&0{,}5^k\\end{pmatrix}$ sube hasta $\\|A^5\\|_\\infty\\approx3{,}1$ antes de bajar y no es menor que 1 hasta $k=8$.

Neumann con $A=\\begin{pmatrix}0{,}2&0{,}1\\\\0&0{,}3\\end{pmatrix}$ y $\\|A\\|_\\infty=0{,}3$: para error menor que $10^{-6}$ bastan $p=11$ sumandos, y la cota $0{,}3^{12}/0{,}7\\approx7{,}6\\cdot10^{-7}$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para ver por qué la norma de una matriz puede ser mayor que 1 y aun así $A^k\\to0$ (matrices no normales), para decidir cuántos términos de la serie de Neumann hacen falta, y para comprobar que $f(A)$ está bien definida: si $\\rho(A)\\ge r$ la serie puede diverger ($1/(1-A)$ con un valor propio $1$, o $\\ln(1+A)$ con $\\rho(A)>1$).`,
  },
]
