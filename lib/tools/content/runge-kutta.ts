import type { ToolSection } from "../registry.ts"

export const rungeKuttaContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Aplica a $y'=f(t,y)$ **cualquier tabla de Butcher**, explícita o implícita: las etapas del primer paso, la solución en todo el intervalo y el orden observado.`,
  },
  {
    title: "Fórmulas",
    body: `$$k_i=f\\Big(t_n+c_ih,\\ y_n+h\\sum_{j=1}^qa_{ij}k_j\\Big),\\qquad y_{n+1}=y_n+h\\sum_{i=1}^qb_ik_i$$

Si la tabla es implícita, las $k_i$ salen de un sistema de ecuaciones, que aquí se resuelve con Newton.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `- [Lobatto IIIC en $y'=-y$ con $h=0{,}1$](/herramientas/runge-kutta-paso-a-paso?metodo=lobatto3c&f=-y&y0=1&fin=1): $y_1=200/221$.
- [Punto medio implícito](/herramientas/runge-kutta-paso-a-paso?metodo=gauss1&f=-y&y0=1&fin=1): $y_1=19/21$.
- [$y'=t$ sin la suma de filas](/herramientas/runge-kutta-paso-a-paso?metodo=sinfilas&f=t&y0=0&fin=1&n=5): sale $h^2/4$ en el primer paso, pero $h^2/2$, que es lo exacto, al pasar a sistema autónomo.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para hacer a mano un paso de Runge-Kutta y comprobarlo. Las condiciones de orden y la región de estabilidad de la tabla están en [tabla de Butcher](/herramientas/tabla-de-butcher).`,
  },
]
