import type { ToolSection } from "../registry.ts"

export const heapContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Un **visualizador de montículos binarios** (min-heap y max-heap): escribes una secuencia de **inserciones** y **extracciones** y la herramienta muestra, paso a paso, el montículo **como árbol y como array**, qué elementos se intercambian al subir o bajar, y cuántas **comparaciones e intercambios** se llevan. También puede **construir el montículo de golpe** con \`heapify\` (el método de Floyd) a partir de un array inicial.

Un montículo binario es un árbol casi completo guardado en un array: la raíz está en la posición $0$ y los hijos de la posición $i$ están en $2i+1$ y $2i+2$ (su padre, en $\\lfloor (i-1)/2\\rfloor$). En un **min-heap**, cada nodo es menor o igual que sus hijos; en un **max-heap**, mayor o igual.`,
  },
  {
    title: "Operaciones y coste",
    body: `- **Insertar.** Se añade al final del array y **sube** (*sift-up*): mientras sea menor que su padre (en un min-heap), se intercambian. Coste $O(\\log n)$.
- **Extraer la raíz.** Se saca el mínimo (o máximo), el **último** elemento ocupa su sitio y **baja** (*sift-down*): se intercambia con el menor de sus hijos mientras sea mayor que él. Coste $O(\\log n)$.
- **Heapify (construcción de Floyd).** Con el array ya cargado, se hace *sift-down* en las posiciones $\\lfloor n/2\\rfloor-1,\\dots,0$. Cuesta $O(n)$, no $O(n\\log n)$: la mayoría de los nodos están abajo y bajan muy poco. Hace menos de $2n$ comparaciones.

Extraer $n$ veces da los elementos ordenados: es el **heapsort**.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Min-heap, insertar $5, 3, 8, 1, 9, 2$ y extraer dos veces:

| Operación | Array |
| --- | --- |
| Insertar 5 | $[5]$ |
| Insertar 3 (sube sobre 5) | $[3,5]$ |
| Insertar 8 | $[3,5,8]$ |
| Insertar 1 (sube sobre 5 y sobre 3) | $[1,3,8,5]$ |
| Insertar 9 | $[1,3,8,5,9]$ |
| Insertar 2 (sube sobre 8) | $[1,3,2,5,9,8]$ |
| Extraer → 1 (el 8 baja, cambia con 2) | $[2,3,8,5,9]$ |
| Extraer → 2 (el 9 baja, con 3 y con 5) | $[3,5,8,9]$ |

Al extraer salen $1$ y $2$, en orden creciente. Con \`heapify\` sobre el array $[4,10,3,5,1]$ se obtiene $[1,4,3,5,10]$ haciendo *sift-down* en las posiciones $1$ y $0$.`,
  },
  {
    title: "Cuándo usarlo",
    body: `Para entender las **colas de prioridad** de **Estructuras de Datos** y **Algoritmia**, y el heapsort, el algoritmo de Dijkstra o el de Huffman, que se apoyan en ellas. La vista de árbol y la de array a la vez ayuda a ver la correspondencia entre las posiciones y los hijos.

Si necesitas ordenar un array con heapsort paso a paso, la herramienta de [ordenación y búsqueda](/herramientas/algoritmos-de-ordenacion) lo incluye con el recuento de comparaciones.`,
  },
]
