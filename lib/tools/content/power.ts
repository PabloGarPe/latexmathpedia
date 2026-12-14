import type { ToolSection } from "../registry.ts"

export const powerContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Aplica el **método de la potencia**, la **potencia inversa** y la inversa **con desplazamiento** para aproximar un autovalor y su autovector: iteraciones normalizadas, **cociente de Rayleigh** y razón de convergencia.`,
  },
  {
    title: "Fórmulas",
    body: `$$x^{(k)}=\\frac{Ax^{(k-1)}}{\\|Ax^{(k-1)}\\|_\\infty},\\qquad\\lambda_k=\\frac{x^{(k)T}Ax^{(k)}}{x^{(k)T}x^{(k)}}$$

El error del vector decrece como $|\\lambda_2/\\lambda_1|^k$. La potencia inversa itera con $A^{-1}$ (resolviendo $Ay=x$) y da el autovalor de menor módulo; con $(A-\\sigma I)^{-1}$ da el más cercano a $\\sigma$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$A=\\begin{pmatrix}2&1\\\\1&2\\end{pmatrix}$ tiene autovalores $3$ y $1$. Desde $(1,0)$, los cocientes de Rayleigh son $2;\\ 2{,}8;\\ 2{,}975610;\\ 2{,}997260;\\ldots\\to3$, con autovector $(1,1)$. La razón es $|\\lambda_2/\\lambda_1|=1/3$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando solo interesa un autovalor, normalmente el mayor, el menor o el más cercano a un valor. Si hay dos autovalores de igual módulo, como un par complejo, el método no converge. Para todos los autovalores exactos usa [autovalores y autovectores](/herramientas/autovalores-autovectores).`,
  },
]
