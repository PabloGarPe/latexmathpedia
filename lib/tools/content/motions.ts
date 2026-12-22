import type { ToolSection } from "../registry.ts"

export const motionsContent: ToolSection[] = [
  {
    title: "Qué clasifica",
    body: `Dada una aplicación afín $f(x)=Ax+b$ de $\\mathbb{R}^2$ o $\\mathbb{R}^3$, dice a qué **grupos** pertenece (**GL**, **SL**, **O**, **SO** y el grupo afín) y, si es un **movimiento** (isometría), de qué tipo: traslación, giro, simetría axial o especular, simetría con deslizamiento, movimiento helicoidal, simetría central o rotatoria. Da el ángulo, el eje, la parte de traslación a lo largo del eje y los **puntos fijos**, y puede componer dos aplicaciones.`,
  },
  {
    title: "Cómo se decide",
    body: `Los grupos salen de la matriz: $GL_n$ si $\\det A\\ne0$; $SL_n$ si $\\det A=1$; $O_n$ si $A^{T}A=I$; $SO_n=O_n\\cap SL_n$. Una afinidad es un movimiento cuando $A\\in O_n$ (conserva distancias), y es **directo** si además $\\det A=1$.

**En el plano:** $\\det A=1$ es un giro de ángulo $\\theta=\\operatorname{atan2}(a_{21},a_{11})$ con centro $(I-A)^{-1}b$, o una traslación si $A=I$; $\\det A=-1$ es una simetría axial, con deslizamiento si $b$ tiene componente a lo largo del eje. **En el espacio:** con $\\det A=1$ el eje es el autovector de autovalor 1 y $\\cos\\theta=(\\operatorname{tr}A-1)/2$; si $b$ tiene componente a lo largo del eje es un movimiento helicoidal. Con $\\det A=-1$, el autovector de autovalor $-1$ es la normal del plano de simetría, y $\\cos\\varphi=(\\operatorname{tr}A+1)/2$ distingue la simetría especular ($\\varphi=0$), la central ($A=-I$) y la rotatoria. Los puntos fijos son las soluciones de $(I-A)x=b$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $A=\\begin{pmatrix}0&-1\\\\1&0\\end{pmatrix}$ y $b=(2,0)$: $A\\in SO_2$, es un giro de 90° con centro $(I-A)^{-1}b=(1,1)$. Con $A=\\mathrm{diag}(1,-1)$ y $b=(5,0)$: es una simetría respecto del eje X compuesta con una traslación de 5 a lo largo de él, una simetría con deslizamiento sin puntos fijos. Las entradas pueden ser fracciones o expresiones como \`sqrt(3)/2\` y \`cos(pi/6)\`.`,
  },
]
