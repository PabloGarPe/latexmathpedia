import type { ToolSection } from "../registry.ts"

export const connectionContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Estudia la **conexión** de un grafo. En uno orientado da las componentes fuertemente conexas, el grafo condensado, las **raíces** y si es una **arborescencia** desde una raíz elegida (niveles, altura y hojas). En uno no orientado da las componentes, si es árbol o bosque, los **puntos de articulación** y los **istmos**.`,
  },
  {
    title: "Resultados clave",
    body: `Un grafo orientado tiene **raíz** si y solo si su condensado tiene un único componente sin arcos de entrada; entonces tiene una arborescencia de salida generadora. Una arborescencia con raíz $r$ tiene grado de entrada $0$ en $r$ y $1$ en el resto, y todo vértice es alcanzable desde $r$. En no orientados, $E-V+c\\ge0$ es el número ciclomático y vale $0$ exactamente en los bosques; un árbol es un bosque conexo con $E=V-1$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $A\\to B\\to C\\to A$, $C\\to D$ y $D\\to E$: las componentes fuertes son $\\{A,B,C\\}$, $\\{D\\}$ y $\\{E\\}$; las raíces son $A$, $B$ y $C$, pues desde cualquiera del ciclo se llega a todo.`,
  },
]
