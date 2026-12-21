import type { ToolSection } from "../registry.ts"

export const basesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Bases, coordenadas y cambios de base (tema 1 de Análisis Numérico Matricial) con **fracciones exactas**: las coordenadas de un vector en una base, la **matriz de cambio de base** $P_{B\\to B'}$, la matriz de una aplicación lineal en dos bases, la **semejanza** $A'=P^{-1}AP$ (con los invariantes que comparte con $A$), una base ortogonal por Gram-Schmidt con las coordenadas por producto escalar, y el **producto de matrices por bloques**.`,
  },
  {
    title: "Fórmulas",
    body: `$$[v]_B=B^{-1}v,\\qquad P_{B\\to B'}=B'^{-1}B,\\qquad [v]_{B'}=P_{B\\to B'}[v]_B,\\qquad P_{B'\\to B}=P_{B\\to B'}^{-1}$$

$$A_{P,Q}=Q^{-1}AP,\\qquad A'=P^{-1}AP\\ (\\det,\\ \\operatorname{tr}\\text{ y }p_A\\text{ no cambian}),\\qquad c_i=\\frac{\\langle v,u_i\\rangle}{\\langle u_i,u_i\\rangle}$$

$$\\begin{pmatrix}A_{11}&A_{12}\\\\A_{21}&A_{22}\\end{pmatrix}\\begin{pmatrix}B_{11}&B_{12}\\\\B_{21}&B_{22}\\end{pmatrix}=\\begin{pmatrix}A_{11}B_{11}+A_{12}B_{21}&A_{11}B_{12}+A_{12}B_{22}\\\\A_{21}B_{11}+A_{22}B_{21}&A_{21}B_{12}+A_{22}B_{22}\\end{pmatrix}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con la base $B=\\{(1,0),(1,1)\\}$ (columnas de $\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$), las coordenadas de $v=(3,2)$ son $B^{-1}v=(1,2)$, porque $1\\cdot(1,0)+2\\cdot(1,1)=(3,2)$.

Ortogonalizando $(1,1,0)$, $(1,0,1)$ y $(0,1,1)$ salen $u_1=(1,1,0)$, $u_2=(\\tfrac12,-\\tfrac12,1)$ y $u_3=(-\\tfrac23,\\tfrac23,\\tfrac23)$, y las coordenadas de $v=(2,3,4)$ son $c_i=\\langle v,u_i\\rangle/\\langle u_i,u_i\\rangle$, sin resolver ningún sistema.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar cambios de base y matrices de aplicaciones lineales hechos a mano, para ver que una diagonalización es una semejanza (si las columnas de $P$ son vectores propios, $P^{-1}AP$ es diagonal) y para comprobar que el producto por bloques da lo mismo que el producto entero, siempre que las columnas de $A$ se partan como las filas de $B$.`,
  },
]
