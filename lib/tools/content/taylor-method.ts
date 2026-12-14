import type { ToolSection } from "../registry.ts"

export const taylorMethodContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve $y'=f(t,y)$ con los **métodos de Taylor** de órdenes 2 y 3, escribiendo las derivadas de $f$, y los compara con Euler, Euler modificado y Heun.`,
  },
  {
    title: "Fórmulas",
    body: `Todos son métodos de un paso $y_{n+1}=y_n+h\\,\\phi(t_n,y_n,h)$. Taylor toma

$$\\phi=f+\\frac h2f^{(1)}+\\frac{h^2}{6}f^{(2)},\\qquad f^{(1)}=\\partial_tf+f\\,\\partial_yf$$

Un método de un paso estable y de orden $p$ converge con orden $p$; es consistente si $\\phi(t,y,0)=f(t,y)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $y'=y-t^2+1$, $y(0)=0{,}5$ en $[0,2]$, cuya solución es $(t+1)^2-\\tfrac{e^t}{2}$, al doblar los pasos el error de Euler se divide por 2, el de los métodos de orden 2 por 4 y el de Taylor 3 por 8.

- [Con $y'=t+y$](/herramientas/metodo-de-taylor?f=t+%2B+y&y0=1&fin=1) se tiene $f^{(1)}=1+t+y$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando las derivadas de $f$ son fáciles de calcular. Para alcanzar el mismo orden evaluando solo $f$ están los métodos de [Runge-Kutta](/herramientas/ecuaciones-diferenciales-numericas).`,
  },
]
