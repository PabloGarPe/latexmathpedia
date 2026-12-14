import type { ToolSection } from "../registry.ts"

export const arborescenceContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La **arborescencia de coste mínimo** de un grafo dirigido con pesos: dada una **raíz**, el conjunto de arcos de menor peso total que forma un árbol dirigido con caminos desde la raíz hasta **todos** los nodos (cada nodo, salvo la raíz, recibe exactamente un arco). Es el equivalente dirigido del árbol de expansión mínimo, y se resuelve con el algoritmo de **Chu-Liu/Edmonds**.

La herramienta enseña cada ronda: el arco de entrada más barato de cada nodo, los **ciclos** que forman, su **contracción** con los pesos reducidos y cómo se **deshacen** al final. Si algún nodo no es alcanzable desde la raíz, avisa de que no existe arborescencia.`,
  },
  {
    title: "Cómo funciona",
    body: `En un grafo dirigido, Prim y Kruskal no sirven. Lo mejor que se puede hacer es elegir para cada nodo el arco de entrada más barato, pero eso puede formar **ciclos**. El algoritmo los resuelve así:

1. Para cada nodo $v\\ne r$, se elige el arco de entrada de menor peso $\\pi(v)$. Si los arcos elegidos no forman ciclos, son una arborescencia y es la óptima.
2. Si forman un ciclo $C$, se **contrae** en un único nodo. A cada arco $(u,v)$ que entra en $C$ se le **resta** el peso del arco elegido que llega a $v$: $w'(u,v)=w(u,v)-w(\\pi(v))$. Los arcos internos del ciclo desaparecen.
3. Se repite el proceso en el grafo contraído (puede haber más ciclos).
4. Al **deshacer** la contracción, la arborescencia usa un arco $(u,v)$ que entra en $C$: se conservan todos los arcos del ciclo **menos** $\\pi(v)$, el que llegaba al mismo nodo.

Restar $w(\\pi(v))$ mide lo que se **ahorra** al romper el ciclo por $v$, y por eso la solución del grafo contraído es óptima en el original. Cuesta $O(nm)$ con esta versión sencilla.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Raíz $R$ y arcos $R\\to A$ (10), $R\\to B$ (12), $A\\to B$ (2), $B\\to C$ (3) y $C\\to A$ (4).

**Ronda 1.** Arcos de entrada más baratos: $A$: $C\\to A$ (4); $B$: $A\\to B$ (2); $C$: $B\\to C$ (3). Forman el ciclo $A\\to B\\to C\\to A$.

**Contracción.** Se contrae $\\{A,B,C\\}$ en $X$. Los arcos que entran: $R\\to A$ pasa a $10-4=6$ y $R\\to B$ a $12-2=10$.

**Ronda 2.** El arco más barato que entra en $X$ es $R\\to A$ (6): no hay más ciclos.

**Deshacer.** $R\\to A$ entra por $A$, así que se descarta $C\\to A$ y se conservan $A\\to B$ y $B\\to C$. La arborescencia es $\\{R\\to A,\\,A\\to B,\\,B\\to C\\}$ y cuesta $10+2+3=15$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de **arborescencias** de Modelos de Optimización de Redes: difusión de información o distribución desde un nodo en una red con sentido (jerarquías, comunicaciones unidireccionales), donde cada nodo debe recibirla por un único camino.

No confundas los problemas: si el grafo **no** es dirigido, lo que buscas es el [árbol de expansión mínimo](/herramientas/arbol-expansion-minimo-prim-kruskal); si lo que quieres son los caminos más baratos desde la raíz a cada nodo (no el conjunto de arcos más barato), usa los [caminos mínimos](/herramientas/caminos-minimos-dijkstra-floyd). Ambos resultados pueden ser distintos: el árbol de caminos mínimos minimiza cada distancia, la arborescencia minimiza el coste total.`,
  },
]
