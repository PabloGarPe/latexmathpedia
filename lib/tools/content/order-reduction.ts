import type { ToolSection } from "../registry.ts"

export const orderReductionContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Escribe una ecuación de orden $m$, $z^{(m)}=g(t,z,z',\\dots)$, como un **sistema de primer orden** de dimensión $m$ con sus condiciones iniciales, lo resuelve con **Runge-Kutta 4** y dibuja la solución y sus derivadas.`,
  },
  {
    title: "Fórmulas",
    body: `Con $y_1=z,\\ y_2=z',\\ \\dots,\\ y_m=z^{(m-1)}$,

$$y_1'=y_2,\\quad y_2'=y_3,\\quad\\dots,\\quad y_{m-1}'=y_m,\\quad y_m'=g(t,y_1,\\dots,y_m)$$

y el dato inicial $y(t_0)=(\\eta_1,\\dots,\\eta_m)$, con $\\eta_k=z^{(k-1)}(t_0)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$z'''=z''-tz+e^t$ con $z(0)=1$, $z'(0)=0$, $z''(0)=2$ queda como

$$y_1'=y_2,\\quad y_2'=y_3,\\quad y_3'=y_3-ty_1+e^t,\\qquad y(0)=(1,0,2)$$

Otro clásico es [el péndulo $z''=-\\sin z$](/herramientas/reduccion-de-orden?orden=2&f=-sin%28z%29&ci=1+0&fin=20&n=400), que para ángulos pequeños se comporta como $z''=-z$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Los métodos numéricos para problemas de valor inicial se plantean para sistemas de primer orden: antes de resolver una ecuación de orden mayor hay que reducirla. Para ecuaciones de primer orden, usa [EDOs numéricas](/herramientas/ecuaciones-diferenciales-numericas).`,
  },
]
