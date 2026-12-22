import type { ToolSection } from "../registry.ts"

export const criticalPointsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Busca los **puntos críticos** de $f$ ($\\nabla f=0$) en una caja alrededor del origen y los clasifica con la **matriz hessiana**: mínimo relativo, máximo relativo, punto de silla o no concluyente.`,
  },
  {
    title: "Criterio",
    body: `En un extremo relativo de una función diferenciable es $\\nabla f(x_0)=0$ (condición necesaria). Si además $f$ es de clase $C^2$: con $H_f(x_0)$ **definida positiva** (todos los autovalores positivos, o menores principales positivos) hay un **mínimo relativo**; **definida negativa**, un **máximo relativo**; **indefinida** (autovalores de ambos signos), un **punto de silla**. Si es semidefinida, el criterio **no concluye**: $x^4+y^4$ tiene un mínimo en el origen y $x^3+y^3$ no tiene extremo, y ambas tienen hessiana nula allí.

Los puntos se hallan con Newton sobre $\\nabla f=0$ desde una malla, así que puede quedar alguno fuera del cubo de búsqueda o sin encontrar.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$f(x,y)=x^3-3x+y^2$ tiene $\\nabla f=(3x^2-3,\\,2y)=0$ en $(1,0)$ y $(-1,0)$. Con $H_f=\\begin{pmatrix}6x&0\\\\0&2\\end{pmatrix}$: en $(1,0)$ vale $\\mathrm{diag}(6,2)$, definida positiva (mínimo); en $(-1,0)$ vale $\\mathrm{diag}(-6,2)$, indefinida (punto de silla).`,
  },
]
