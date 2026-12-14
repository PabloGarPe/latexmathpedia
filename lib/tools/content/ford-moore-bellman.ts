import type { ToolSection } from "../registry.ts"

export const fordMooreBellmanContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Los **caminos de coste mínimo desde un nodo** en un grafo dirigido con costes **de cualquier signo**, con el algoritmo de **Ford-Moore-Bellman**, y la **detección de ciclos de coste negativo**: si existe uno alcanzable desde el origen, no hay camino mínimo y la herramienta **muestra el ciclo**, su coste y los nodos que siguen mejorando.

A diferencia de Dijkstra, el algoritmo avanza **por niveles**: el nivel $k$ da la mejor distancia usando caminos de **a lo sumo $k$ arcos**. Verás la tabla de distancias de cada nivel con las que mejoran marcadas, los predecesores sobre el grafo y, al final, el camino mínimo hasta el destino.`,
  },
  {
    title: "Cómo funciona",
    body: `Sea $d_k(j)$ la distancia mínima de la raíz a $j$ con caminos de a lo sumo $k$ arcos. Se parte de $d_0(\\text{raíz})=0$ y $d_0(j)=\\infty$, y cada nivel se calcula **solo con el anterior**:
$$d_k(j)=\\min\\Bigl(d_{k-1}(j),\;\\min_{(i,j)}\\bigl[d_{k-1}(i)+c_{ij}\\bigr]\\Bigr).$$

- **Convergencia.** Un camino mínimo no repite nodos, así que tiene como mucho $n-1$ arcos. Si $d_k=d_{k-1}$ para algún $k\\le n-1$, el algoritmo se detiene: ya son las distancias mínimas.
- **Ciclo negativo.** Si en el nivel $n$ todavía mejora alguna distancia, hay un ciclo de coste negativo alcanzable desde la raíz: dando una vuelta más siempre se baja. Siguiendo $n$ veces los predecesores desde un nodo que mejora se cae dentro del ciclo, y se recorre para listarlo.
- **Camino.** Cada vez que una distancia mejora se anota el predecesor; al terminar, el camino mínimo se lee hacia atrás desde el destino.

El coste es $O(nm)$. Los ciclos negativos que no se alcanzan desde la raíz no afectan al resultado.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Arcos $S\\to A$ (4), $S\\to B$ (5), $B\\to A$ (−3), $A\\to C$ (2) y $B\\to C$ (6). Distancias desde $S$ por niveles:

| Nivel | $S$ | $A$ | $B$ | $C$ |
| --- | --- | --- | --- | --- |
| 0 | 0 | $\\infty$ | $\\infty$ | $\\infty$ |
| 1 | 0 | 4 | 5 | $\\infty$ |
| 2 | 0 | **2** | 5 | **6** |
| 3 | 0 | 2 | 5 | **4** |
| 4 | 0 | 2 | 5 | 4 |

En el nivel 4 no cambia nada: las distancias son $(0,2,5,4)$ y el camino mínimo a $C$ es $S\\to B\\to A\\to C$, de coste $5-3+2=4$. Si se añade el arco $C\\to B$ con coste $-2$, se forma el ciclo $B\\to A\\to C\\to B$ de coste $-3+2-2=-3$ y las distancias siguen bajando en el nivel $n$: la herramienta lo detecta y dibuja el ciclo.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de **caminos mínimos con costes negativos** de Modelos de Optimización de Redes: cuando algún arco representa un beneficio o una bonificación, o para comprobar si una red tiene ciclos de coste negativo (que además son los que mejoran un flujo en el [flujo de coste mínimo](/herramientas/flujo-coste-minimo-klein)).

Si todos los costes son no negativos, [Dijkstra](/herramientas/caminos-minimos-dijkstra-floyd) hace menos trabajo. Aquí el grafo es siempre dirigido: en uno no dirigido, una sola arista negativa ya es un ciclo negativo (ida y vuelta).`,
  },
]
