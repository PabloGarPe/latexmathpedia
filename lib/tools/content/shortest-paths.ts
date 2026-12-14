import type { ToolSection } from "../registry.ts"

export const shortestPathsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Los **caminos de coste mínimo** de un grafo con pesos, con tres algoritmos y cada paso a la vista:

- **Dijkstra**, desde un nodo y con pesos **no negativos**: va fijando los nodos por orden de distancia.
- **Bellman-Ford**, desde un nodo y con pesos **de cualquier signo**: repite pasadas sobre todos los arcos y avisa si hay un **ciclo de coste negativo**, mostrándolo.
- **Floyd-Warshall**, entre **todos los pares** de nodos: una matriz de distancias que se mejora permitiendo pasar por un nodo más en cada paso.

Escribe el grafo como lista de aristas (\`A-B 7\`) o como matriz de pesos (un 0 es «sin arista»), dirigido o no, y elige origen y destino. El dibujo muestra la distancia provisional de cada nodo, el árbol de caminos y, al final, el camino mínimo.`,
  },
  {
    title: "Cómo funcionan",
    body: `Los tres se apoyan en la misma idea, la **relajación**: si ir a $v$ pasando por $u$ sale más barato que lo conocido, $d(v)\\leftarrow d(u)+c_{uv}$.

**Dijkstra.** Con $d(\\text{origen})=0$ y el resto $\\infty$, en cada paso se **fija** el nodo no fijado de menor $d$ (ya no puede mejorar, porque todo camino alternativo pasaría por nodos más lejanos y costes $\\ge 0$) y se relajan sus aristas de salida. Con una cola de prioridad cuesta $O((n+m)\\log n)$.

**Bellman-Ford.** Hace hasta $n-1$ pasadas relajando **todos** los arcos: tras la pasada $k$, $d(v)$ es el mínimo entre caminos de a lo sumo $k$ arcos. Si no mejora nada en una pasada, termina. Si en la pasada $n$ **todavía** mejora algo, hay un ciclo de coste negativo alcanzable: siguiendo los predecesores se encuentra el ciclo. Cuesta $O(nm)$.

**Floyd-Warshall.** Con $D^{(0)}$ la matriz de pesos directos,
$$D^{(k)}_{ij}=\\min\\bigl(D^{(k-1)}_{ij},\;D^{(k-1)}_{ik}+D^{(k-1)}_{kj}\\bigr),$$
y $D^{(n)}$ contiene las distancias mínimas. Un valor **negativo en la diagonal** delata un ciclo negativo. Cuesta $O(n^3)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Grafo no dirigido con aristas $A$–$B$ (7), $A$–$C$ (9), $A$–$F$ (14), $B$–$C$ (10), $B$–$D$ (15), $C$–$D$ (11), $C$–$F$ (2), $D$–$E$ (6) y $E$–$F$ (9). Caminos mínimos desde $A$ con Dijkstra:

| Paso | Se fija | Etiquetas provisionales tras relajar |
| --- | --- | --- |
| 0 | — | $A=0$, el resto $\\infty$ |
| 1 | $A\\,(0)$ | $B=7$, $C=9$, $F=14$ |
| 2 | $B\\,(7)$ | $D=7+15=22$ |
| 3 | $C\\,(9)$ | $D=9+11=20$, $F=9+2=11$ |
| 4 | $F\\,(11)$ | $E=11+9=20$ |
| 5 | $D\\,(20)$ y $E\\,(20)$ | sin cambios |

El camino mínimo de $A$ a $E$ es $A\\to C\\to F\\to E$, de coste $9+2+9=20$. Observa que $F$ se mejoró de $14$ a $11$ al fijar $C$: ir directo no era lo más barato.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de **caminos mínimos** de Modelos de Optimización de Redes, Algoritmia y Estructura de Datos. Elige el algoritmo según el problema:

- pesos $\\ge 0$ y un solo origen: **Dijkstra**, el más rápido;
- pesos negativos (o si quieres detectar un ciclo negativo): **Bellman-Ford**;
- distancias entre todos los pares, o grafos pequeños y densos: **Floyd-Warshall**.

Dijkstra con un peso negativo da resultados incorrectos, por eso la herramienta lo rechaza. Con un ciclo negativo no existe el camino mínimo (se podría dar vueltas y bajar sin límite): Bellman-Ford y Floyd lo avisan (con el [algoritmo de Ford-Moore-Bellman](/herramientas/ford-moore-bellman-ciclos-negativos) por niveles puedes ver el ciclo con más detalle). Para conectar todos los nodos con el menor coste total mira el [árbol de expansión mínimo](/herramientas/arbol-expansion-minimo-prim-kruskal), y para enviar mercancía por una red con capacidades, el [flujo máximo](/herramientas/flujo-maximo-ford-fulkerson).`,
  },
]
