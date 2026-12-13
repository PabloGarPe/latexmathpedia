import type { ToolSection } from "../registry.ts"

export const linearSystemContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve sistemas de ecuaciones lineales por **Gauss-Jordan** con fracciones exactas y los clasifica con el teorema de **Rouché-Frobenius**: compatible determinado, compatible indeterminado (con la solución en paramétricas) o incompatible.`,
  },
  {
    title: "Fórmulas",
    body: `Sea $A x=b$ con $n$ incógnitas. El teorema compara el rango de la matriz de coeficientes con el de la ampliada:

- $\\operatorname{rg}(A)<\\operatorname{rg}(A|b)$: **incompatible**.
- $\\operatorname{rg}(A)=\\operatorname{rg}(A|b)=n$: **compatible determinado**.
- $\\operatorname{rg}(A)=\\operatorname{rg}(A|b)<n$: **compatible indeterminado**, con $n-\\operatorname{rg}(A)$ parámetros.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$$\\begin{cases}2x+y-z=8\\\\-3x-y+2z=-11\\\\-2x+y+2z=-3\\end{cases}$$

Gauss-Jordan lleva la ampliada a la identidad a la izquierda, con tres pivotes: $\\operatorname{rg}(A)=\\operatorname{rg}(A|b)=3$. Es compatible determinado y la solución es $x=2$, $y=3$, $z=-1$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para resolver y discutir sistemas numéricos sin errores de redondeo. Si tu sistema tiene un parámetro, prueba los valores críticos (los que anulan el determinante de $A$) uno a uno: la calculadora trabaja solo con números.`,
  },
]
