import type { ToolSection } from "../registry.ts"

export const orderReductionContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Escribe una ecuación de orden $n$, $y^{(n)}=F(x,y,y',\\dots)$, como un **sistema de primer orden** con sus condiciones iniciales, lo resuelve con **Runge-Kutta 4** y dibuja la solución y sus derivadas.`,
  },
  {
    title: "Fórmulas",
    body: `Con $u_1=y,\\ u_2=y',\\ \\dots,\\ u_n=y^{(n-1)}$,

$$u_1'=u_2,\\quad u_2'=u_3,\\quad\\dots,\\quad u_{n-1}'=u_n,\\quad u_n'=F(x,u_1,\\dots,u_n)$$

y las condiciones $u_k(x_0)=y^{(k-1)}(x_0)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El oscilador amortiguado $y''=-y-0{,}2y'$ con $y(0)=1$, $y'(0)=0$ queda como $u_1'=u_2$, $u_2'=-u_1-0{,}2u_2$, con $u(0)=(1,0)$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Los métodos numéricos para problemas de valor inicial están pensados para sistemas de primer orden: antes de resolver una ecuación de orden mayor hay que reducirla. Para ecuaciones de primer orden, usa [EDOs numéricas](/herramientas/ecuaciones-diferenciales-numericas).`,
  },
]
