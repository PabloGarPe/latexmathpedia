import type { ToolSection } from "../registry.ts"

export const spanningTreeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `El **árbol de expansión de coste mínimo** de un grafo no dirigido con pesos: el conjunto de aristas que conecta todos los nodos, sin ciclos, con la menor suma de pesos. Lo resuelve con los dos algoritmos clásicos, **Prim** y **Kruskal**, y enseña cada paso sobre el grafo: qué aristas se consideran, cuál se acepta y por qué se descarta otra.

Si el grafo **no es conexo** no existe un árbol que lo cubra entero: Kruskal devuelve un **bosque** (un árbol mínimo por componente) y Prim cubre solo la componente del nodo de partida, y la herramienta lo dice.`,
  },
  {
    title: "Cómo funcionan",
    body: `Ambos son **voraces** y se apoyan en la propiedad de corte: la arista más barata que cruza cualquier corte del grafo pertenece a algún árbol mínimo.

**Prim.** Parte de un nodo y hace crecer **un solo árbol**: en cada paso añade la arista más barata de las que unen un nodo del árbol con uno de fuera. Se detiene al tener los $n$ nodos, es decir, $n-1$ aristas. Con una cola de prioridad cuesta $O(m\\log n)$.

**Kruskal.** Ordena todas las aristas por peso y las recorre en ese orden, aceptando cada una si **une dos componentes distintas** y descartándola si cierra un ciclo (sus dos extremos ya están conectados). Se detiene al aceptar $n-1$ aristas. Se implementa con una estructura *union-find* y cuesta $O(m\\log m)$.

Con pesos repetidos puede haber **varios árboles mínimos**, pero todos tienen el **mismo coste**; la herramienta desempata por el orden en que escribiste las aristas.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Grafo con aristas $A$–$B$ (7), $A$–$D$ (5), $B$–$C$ (8), $B$–$D$ (9), $B$–$E$ (7), $C$–$E$ (5), $D$–$E$ (15), $D$–$F$ (6), $E$–$F$ (8), $E$–$G$ (9) y $F$–$G$ (11). Kruskal las ordena y recorre:

| Arista | Peso | Decisión |
| --- | --- | --- |
| $A$–$D$ | 5 | se acepta |
| $C$–$E$ | 5 | se acepta |
| $D$–$F$ | 6 | se acepta |
| $A$–$B$ | 7 | se acepta |
| $B$–$E$ | 7 | se acepta (une $\\{A,B,D,F\\}$ con $\\{C,E\\}$) |
| $B$–$C$ | 8 | descartada: $B$ y $C$ ya están conectados |
| $E$–$F$ | 8 | descartada: cierra un ciclo |
| $B$–$D$ | 9 | descartada |
| $E$–$G$ | 9 | se acepta |

Con $n-1=6$ aristas el árbol está completo y su coste es $5+5+6+7+7+9=39$. Prim desde $A$ llega al mismo coste con las mismas aristas, añadiéndolas en otro orden.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de **árbol de expansión mínimo** de Modelos de Optimización de Redes, Algoritmia y Estructura de Datos (y de Matemática Discreta): diseñar una red de cableado, tuberías o carreteras que una todos los puntos con el menor coste.

Prim va mejor en grafos **densos** (muchas aristas) y Kruskal en los **dispersos**. Ninguno vale para grafos dirigidos: allí el problema se llama [arborescencia de coste mínimo](/herramientas/arborescencia-coste-minimo) y se resuelve con otro algoritmo (Chu-Liu/Edmonds). Para el camino más barato entre dos nodos concretos (no para conectarlos todos) usa los [caminos mínimos](/herramientas/caminos-minimos-dijkstra-floyd).`,
  },
]
