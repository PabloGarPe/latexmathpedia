import type { ToolSection } from "../registry.ts"

export const graphPropertiesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dado un grafo, dirigido o no, escrito como **lista de aristas** o como **matriz de adyacencia**, la herramienta lo dibuja y calcula sus **grados** (de entrada y de salida en un dirigido), la secuencia de grados, si es regular, sus **componentes conexas** (y las **fuertemente conexas** si es dirigido) y la **matriz de accesibilidad** con dos métodos: las **potencias booleanas** de la matriz de adyacencia y el **algoritmo de Warshall**, con todos los pasos intermedios.`,
  },
  {
    title: "Fórmulas",
    body: `- **Lema del apretón de manos**: en un grafo no dirigido $\\sum_v \\deg(v)=2|E|$; en uno dirigido, $\\sum_v \\deg^+(v)=\\sum_v \\deg^-(v)=|E|$.
- **Accesibilidad por potencias**: $(A^k)_{ij}=1$ si hay un camino de exactamente $k$ pasos de $i$ a $j$ (producto booleano). La matriz de accesibilidad es $R=A\\lor A^2\\lor\\dots\\lor A^n$.
- **Warshall**: $W^{(k)}_{ij}=W^{(k-1)}_{ij}\\lor\\left(W^{(k-1)}_{ik}\\land W^{(k-1)}_{kj}\\right)$, partiendo de $W^{(0)}=A$. Cuesta $O(n^3)$.

Un 1 en la diagonal de $R$ significa que el nodo está en un ciclo. Dos nodos están en la misma componente fuertemente conexa si cada uno alcanza al otro.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con el grafo dirigido $1\\to2\\to3\\to1$ y $3\\to4\\to5$: el nodo $1$ alcanza a $1,2,3,4,5$ (pasando por el ciclo), el $4$ solo al $5$ y el $5$ a ninguno. Las componentes fuertemente conexas son $\\{1,2,3\\}$, $\\{4\\}$ y $\\{5\\}$. En Warshall, el paso $k=3$ añade las celdas que pasan por el nodo $3$, como $(1,4)$ y $(2,5)$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de grafos de Matemática Discreta: comprobar grados, ver si un grafo es conexo o fuertemente conexo, y obtener la matriz de accesibilidad con el método que pida el enunciado. La misma lectura de grafos la usan las demás herramientas de grafos.`,
  },
]
