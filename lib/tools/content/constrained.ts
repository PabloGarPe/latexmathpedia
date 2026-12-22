import type { ToolSection } from "../registry.ts"

export const constrainedContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Los **extremos condicionados** de $f$ sobre la variedad $g=0$ por el **método de los multiplicadores de Lagrange**: resuelve $\\nabla f=\\lambda\\nabla g$, $g=0$ y clasifica cada solución.`,
  },
  {
    title: "Teoría",
    body: `Si $f$ alcanza un extremo condicionado en $x_0$ de $\\{g=0\\}$ y $\\nabla g(x_0)\\ne0$, existe $\\lambda$ con $\\nabla f(x_0)=\\lambda\\nabla g(x_0)$ (**teorema de Lagrange**: $\\nabla f$ es perpendicular al espacio tangente). Los puntos así son los candidatos. Con la **función de Lagrange** $L=f-\\lambda g$, la condición suficiente mira la hessiana $H_L(x_0)$ restringida al espacio tangente $\\ker\\nabla g(x_0)$: definida positiva da un **mínimo condicionado**, definida negativa un **máximo condicionado**. Si la variedad es compacta, el máximo y el mínimo absolutos existen y están entre los candidatos.

Se resuelve con Newton desde una malla de puntos de partida dentro del cubo elegido; puede haber puntos fuera de él.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$f=x+y$ sobre $x^2+y^2=1$: $(1,1)=\\lambda(2x,2y)$ da $x=y=\\pm\\tfrac1{\\sqrt2}$ y $\\lambda=\\pm\\tfrac1{\\sqrt2}$. El máximo es $\\sqrt2$ en $\\left(\\tfrac1{\\sqrt2},\\tfrac1{\\sqrt2}\\right)$ y el mínimo $-\\sqrt2$ en el opuesto.`,
  },
]
