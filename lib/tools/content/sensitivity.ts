import type { ToolSection } from "../registry.ts"

export const sensitivityContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve un programa lineal y, sobre la **base óptima**, da los **precios sombra** de cada restricción, los **costes reducidos** y los **rangos** en los que pueden moverse los términos independientes $b_i$ y los coeficientes $c_j$ sin que cambie la base óptima.`,
  },
  {
    title: "Fórmulas",
    body: `Con la base $B$: $\\mathbf{x}_B=B^{-1}\\mathbf{b}$, precios sombra $\\mathbf{y}=\\mathbf{c}_B B^{-1}$ y costes reducidos $d_j=c_j-\\mathbf{y}A_j$. Al cambiar $b_i$ en $\\delta$, la base sigue siendo factible mientras $\\mathbf{x}_B+\\delta\\,B^{-1}\\mathbf{e}_i\\ge0$, y entonces $z^*$ cambia en $y_i\\delta$. Un coste no básico puede mejorar hasta anular su coste reducido; uno básico, mientras todos los $d_j$ conserven su signo con la fila de $B^{-1}A$ correspondiente.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $\\max\\,3x_1+5x_2$ con $x_1\\le4$, $2x_2\\le12$, $3x_1+2x_2\\le18$ los precios sombra son $(0,\\,3/2,\\,1)$: una unidad más en la segunda restricción vale $3/2$ y es válida entre $6$ y $18$; la primera no está saturada y su precio es $0$. El coeficiente $c_1=3$ puede variar entre $0$ y $15/2$ sin cambiar el óptimo.`,
  },
]
