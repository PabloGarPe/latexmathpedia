import type { ToolSection } from "../registry.ts"

export const linearOdeSystemContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Para un sistema lineal $x'=A(t)x+b(t)$ de dimensión 1 a 3 calcula la **matriz fundamental** $\\Phi$ con $\\Phi(t_0)=I$, comprueba la **fórmula de Liouville** y resuelve el problema de valores iniciales con la **fórmula de Lagrange**, contrastándola con la integración directa.`,
  },
  {
    title: "Fórmulas",
    body: `Las columnas de $\\Phi$ son soluciones del sistema homogéneo y $\\Phi'=A\\Phi$. **Liouville**: $\\det\\Phi(t)=\\det\\Phi(t_0)\\,e^{\\int_{t_0}^t\\operatorname{tr}A(s)\\,ds}$, de modo que $\\Phi$ es invertible en todo instante. **Lagrange** (variación de constantes): $x(t)=\\Phi(t)\\Big[x_0+\\int_{t_0}^t\\Phi(s)^{-1}b(s)\\,ds\\Big]$. Si $A$ es constante, $\\Phi(t)=e^{(t-t_0)A}$ y las dos fórmulas se simplifican. La solución general es la de la homogénea más una particular.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $A=\\begin{pmatrix}0&1\\\\-1&0\\end{pmatrix}$ (giro) la traza es $0$ y $\\det\\Phi\\equiv1$ para todo $t$. Con $A=\\operatorname{diag}(t,1)$ se tiene $\\Phi=\\operatorname{diag}(e^{t^2/2},e^t)$, de determinante $e^{t^2/2+t}=e^{\\int(t+1)}$.`,
  },
]
