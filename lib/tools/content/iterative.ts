import type { ToolSection } from "../registry.ts"

export const iterativeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve un sistema $Ax=b$ con los métodos de **Jacobi**, **Gauss-Seidel** y **SOR**: tabla de iteraciones, matriz de iteración $B$, su **radio espectral**, criterios de convergencia, gráfico del residuo y el $\\omega$ óptimo de SOR en matrices tridiagonales.`,
  },
  {
    title: "Fórmulas",
    body: `Con $A=D+L+U$, los tres son $x^{(k+1)}=Bx^{(k)}+c$:

$$B_J=-D^{-1}(L+U),\\qquad B_{GS}=-(D+L)^{-1}U,\\qquad B_\\omega=(D+\\omega L)^{-1}\\big((1-\\omega)D-\\omega U\\big)$$

El método converge para cualquier $x^{(0)}$ si y solo si $\\rho(B)<1$. Si $A$ es tridiagonal y los autovalores de $B_J$ son reales con $\\rho(B_J)<1$:

$$\\omega^*=\\frac{2}{1+\\sqrt{1-\\rho(B_J)^2}}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $A=\\begin{pmatrix}4&-1&0\\\\-1&4&-1\\\\0&-1&4\\end{pmatrix}$ y $b=(3,2,3)^T$, con solución $(1,1,1)$: $\\rho(B_J)=0{,}353553$ y $\\rho(B_{GS})=0{,}125=\\rho(B_J)^2$. Desde el vector nulo y con tolerancia $10^{-6}$, Jacobi necesita 15 iteraciones y Gauss-Seidel 9.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para sistemas grandes y dispersos, donde una factorización es cara, y para comprobar iteraciones hechas a mano. Comprueba antes la dominancia diagonal: reordenar las ecuaciones puede convertir un método que diverge en uno que converge.`,
  },
]
