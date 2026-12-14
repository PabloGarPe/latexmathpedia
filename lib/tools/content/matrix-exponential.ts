import type { ToolSection } from "../registry.ts"

export const matrixExponentialContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula de forma exacta la **exponencial de una matriz** $e^{tA}$, que es la **matriz fundamental principal** del sistema $x'=Ax$ ($\\Phi'=A\\Phi$, $\\Phi(0)=I$), para matrices de $2\\times 2$ a $4\\times 4$. Cubre el caso diagonalizable, el de bloques de Jordan, con potencias de $t$, y el de autovalores complejos, con senos y cosenos. Comprueba que $\\Phi'=A\\Phi$, aplica la **fórmula de Liouville** y, si das $x(0)$, escribe la solución $x(t)=e^{tA}x(0)$.`,
  },
  {
    title: "Cómo se calcula",
    body: `Si $A=PDP^{-1}$ con $D$ diagonal, $e^{tA}=Pe^{tD}P^{-1}$ y $e^{tD}$ lleva $e^{\\lambda_i t}$ en la diagonal. En general, cada entrada de $e^{tA}$ es combinación de las funciones que resuelven $p(D)y=0$, con $p$ el polinomio característico:

- $t^k e^{\\lambda t}$ para cada raíz $\\lambda$ y $k$ menor que su multiplicidad;
- $t^k e^{\\alpha t}\\cos(\\beta t)$ y $t^k e^{\\alpha t}\\sin(\\beta t)$ para cada par $\\alpha\\pm\\beta i$.

Se escribe $e^{tA}=\\sum_i \\varphi_i(t)\\,C_i$ y las matrices $C_i$ salen de imponer $\\Phi^{(j)}(0)=A^j$. La **fórmula de Liouville** da el determinante sin calcular la matriz:

$$\\det\\Phi(t)=\\det\\Phi(t_0)\\,e^{\\int_{t_0}^{t}\\operatorname{tr}A\\,ds}=e^{t\\operatorname{tr}A}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $A=\\begin{pmatrix}2&-1\\\\1&2\\end{pmatrix}$, los autovalores son $2\\pm i$ y

$$e^{tA}=e^{2t}\\begin{pmatrix}\\cos t&-\\sin t\\\\ \\sin t&\\cos t\\end{pmatrix}.$$

Su determinante es $e^{4t}=e^{t\\operatorname{tr}A}$, como dice Liouville. Con un bloque de Jordan, $A=\\begin{pmatrix}2&1\\\\0&2\\end{pmatrix}$ da $e^{tA}=e^{2t}\\begin{pmatrix}1&t\\\\0&1\\end{pmatrix}$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para resolver sistemas lineales homogéneos con coeficientes constantes y problemas de valor inicial, y para comprobar una matriz fundamental hecha a mano. Si el polinomio característico tiene un factor irreducible de grado 3 o más, los autovalores no se escriben con raíces y la herramienta da $e^{tA}$ solo en decimales. Para el comportamiento cualitativo en el plano, mira el [clasificador de campos lineales](/herramientas/clasificacion-campos-lineales-plano).`,
  },
]
