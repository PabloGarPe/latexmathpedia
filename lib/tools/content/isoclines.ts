import type { ToolSection } from "../registry.ts"

export const isoclinesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dibuja el **campo de direcciones** de $y'=f(t,y)$, sus **curvas de nivel** $\\Gamma_c$ y la solución que pasa por un punto, sin necesidad de resolver la ecuación.`,
  },
  {
    title: "Fórmulas",
    body: `Si $y(t)$ es solución, su vector tangente en $(t,y(t))$ es $(1,f(t,y(t)))$. Las curvas de nivel

$$\\Gamma_c=\\{(t,y):\\ f(t,y)=c\\}$$

reúnen los puntos en los que las soluciones tienen la misma pendiente $c$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `- $y'=t+y$: las curvas de nivel son las rectas $y=c-t$; al cruzar $y=-t$ las soluciones tienen pendiente 0. La solución general es $y=Ce^t-t-1$.
- [$y'=t^2+y^2$](/herramientas/isoclinas-y-campo-de-direcciones?f=t%5E2%2By%5E2&niveles=1%2F4+1+9%2F4+4): las curvas de nivel son circunferencias de radio $\\sqrt c$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para entender el comportamiento de las soluciones antes de calcularlas. Para aproximarlas numéricamente, usa [EDOs numéricas](/herramientas/ecuaciones-diferenciales-numericas).`,
  },
]
