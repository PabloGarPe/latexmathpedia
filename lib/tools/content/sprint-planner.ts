import type { ToolSection } from "../registry.ts"

export const sprintPlannerContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Reparte un **backlog de producto priorizado** en sprints según la **velocidad** del equipo, indica si cada historia tiene un tamaño razonable, **prevé cuántos sprints** hacen falta con la mejor, la media y la peor velocidad histórica y dibuja el **burndown** ideal del primer sprint junto al real.`,
  },
  {
    title: "Reglas",
    body: `La velocidad es la cantidad de puntos que el equipo termina por sprint (la media de sprints anteriores). Una historia sana mide entre $\\tfrac1{10}$ y $\\tfrac16$ de la velocidad: más grande es difícil de estimar y hay que **dividirla**; si supera la velocidad no cabe en ningún sprint. Para planificar se ordena por prioridad y se llena el sprint hasta la velocidad. La previsión es $\\lceil\\text{puntos restantes}/v\\rceil$ con $v$ máxima, media y mínima. El burndown ideal baja linealmente de los puntos comprometidos a $0$ en los días del sprint.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con velocidad $20$ y un backlog de $58$ puntos, una historia de $21$ puntos no cabe en un sprint y debe dividirse; las de $13$ y $8$ ($>20/6\\approx3{,}3$) son grandes y conviene dividirlas. Con velocidades históricas $18,22,20,24$ la previsión es $\\lceil58/24\\rceil=3$, $\\lceil58/21\\rceil=3$ y $\\lceil58/18\\rceil=4$ sprints.`,
  },
]
