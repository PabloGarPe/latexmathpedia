import type { ToolSection } from "../registry.ts"

export const multivariableContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Para una función $f:\\mathbb R^n\\to\\mathbb R$ (o varias funciones, para la jacobiana) calcula simbólicamente el **gradiente**, la matriz **jacobiana** y la **hessiana**, y en el punto que elijas el **plano tangente**, la **derivada direccional** y la comparación de $f(x_0+h)$ con el **polinomio de Taylor de orden 2**.`,
  },
  {
    title: "Fórmulas",
    body: `$\\nabla f=\\left(\\dfrac{\\partial f}{\\partial x_1},\\dots,\\dfrac{\\partial f}{\\partial x_n}\\right)$; si $f$ es diferenciable en $x_0$, la derivada en la dirección $v$ es $\\dfrac{\\partial f}{\\partial v}(x_0)=\\nabla f(x_0)\\cdot\\dfrac{v}{\\|v\\|}$ y es máxima en la dirección de $\\nabla f$. El plano tangente es $z=f(x_0)+\\nabla f(x_0)\\cdot(x-x_0)$. El **teorema de Schwarz** dice que, si las derivadas segundas son continuas, la hessiana es simétrica. El polinomio de Taylor de orden 2 es $P_2(x_0+h)=f(x_0)+\\nabla f(x_0)\\cdot h+\\tfrac12\\,h^TH_f(x_0)\\,h$, y por el teorema de Young $f(x_0+h)-P_2(x_0+h)=o(\\|h\\|^2)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $f(x,y)=x^2y+\\sin y$ en $(2,1)$: $\\nabla f=(2xy,\\;x^2+\\cos y)=(4,\\;4+\\cos1)$ y $H_f=\\begin{pmatrix}2y&2x\\\\2x&-\\sin y\\end{pmatrix}=\\begin{pmatrix}2&4\\\\4&-\\sin1\\end{pmatrix}$, simétrica como asegura Schwarz.`,
  },
]
