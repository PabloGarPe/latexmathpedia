import type { ToolSection } from "../registry.ts"

export const eulerHamiltonContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Decide si un grafo, dirigido o no, tiene un **circuito o camino euleriano** (que recorre todas las aristas una sola vez) y un **ciclo o camino hamiltoniano** (que pasa por todos los nodos una sola vez), explica por qué sí o por qué no, y **dibuja el recorrido numerando las aristas** en el orden en que se recorren.`,
  },
  {
    title: "Cómo funciona",
    body: `**Euler** (caracterización de Euler y Hierholzer). Un grafo no dirigido con todas sus aristas en un mismo grupo conexo tiene:

- **circuito euleriano** si todos los nodos tienen grado par;
- **camino euleriano** (no cerrado) si exactamente dos nodos tienen grado impar, y entonces empieza en uno y acaba en el otro.

En un grafo dirigido, el circuito pide $\\deg^+(v)=\\deg^-(v)$ en todos los nodos, y el camino, un nodo con una salida de más y otro con una entrada de más. El recorrido se construye con **Hierholzer**: se avanza por aristas sin usar hasta quedar atascado y se van cosiendo los ciclos.

**Hamilton.** No existe una caracterización sencilla: es un problema **NP-completo**. La herramienta lo resuelve por **vuelta atrás** (hasta 20 nodos), extendiendo el camino con un nodo sin visitar adyacente al último. Una condición suficiente es el teorema de Dirac: si $\\deg(v)\\ge n/2$ para todo $v$ y $n\\ge3$, hay ciclo hamiltoniano.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El grafo con aristas $A\\text{-}B$, $B\\text{-}C$, $C\\text{-}D$, $D\\text{-}A$, $A\\text{-}C$ tiene grados $A=3$, $B=2$, $C=3$, $D=2$: dos nodos impares, así que hay un **camino euleriano** de $A$ a $C$ y no un circuito. Además tiene el ciclo hamiltoniano $A\\to B\\to C\\to D\\to A$. Los siete puentes de Königsberg, en cambio, daban cuatro nodos de grado impar (3, 3, 3 y 5): no hay recorrido que los cruce todos una sola vez.`,
  },
  {
    title: "Cuándo usarla",
    body: `En los ejercicios de recorridos de Matemática Discreta: comprobar la condición de Euler antes de buscar el circuito, encontrar un camino concreto o ver si un grafo tiene ciclo hamiltoniano. Si no hay ciclo hamiltoniano, la herramienta lo confirma tras agotar la búsqueda, lo que sirve para contrastar un contraejemplo.`,
  },
]
