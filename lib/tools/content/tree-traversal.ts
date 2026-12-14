import type { ToolSection } from "../registry.ts"

export const treeTraversalContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dibuja un árbol con raíz y calcula sus cuatro recorridos: **preorden**, **inorden** (si es binario), **postorden** y **por niveles** (en anchura). También da la altura, las hojas, el número máximo de hijos y, para cada nodo, su padre, su profundidad, sus hijos y su lugar en cada recorrido. Se escribe como lista de aristas o matriz de adyacencia, y si es dirigido las aristas van del padre al hijo.`,
  },
  {
    title: "Cómo funciona",
    body: `Los recorridos en profundidad son recursivos y solo cambia **cuándo se visita la raíz del subárbol**:

- **preorden**: la raíz, y luego los hijos de izquierda a derecha;
- **inorden** (solo binarios): subárbol izquierdo, raíz, subárbol derecho;
- **postorden**: los hijos y, al final, la raíz.

El recorrido **por niveles** usa una cola: se visita la raíz, se encolan sus hijos y se repite. Los hijos de un nodo se ordenan según aparecen las aristas. En un árbol binario con un solo hijo, el inorden depende de si es el izquierdo o el derecho, y se elige. Un árbol de $n$ nodos es un grafo conexo con $n-1$ aristas y sin ciclos.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con raíz $A$, hijos $B,C$ de $A$, $D,E$ de $B$, $F$ de $C$ y $G$ de $E$: el **preorden** es $A,B,D,E,G,C,F$; el **postorden**, $D,G,E,B,F,C,A$; el **inorden** (con $F$ como hijo izquierdo de $C$), $D,B,G,E,A,F,C$; y por niveles, $A,B,C,D,E,F,G$. La altura es $3$ y las hojas son $D,G,F$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En los ejercicios de árboles de Matemática Discreta y de Estructuras de Datos: comprobar recorridos, reconstruir el orden de un árbol de expresiones (el postorden da la notación polaca inversa) o contrastar la altura y las hojas. Si el grafo que escribes no es un árbol, te dice qué le falta o qué le sobra.`,
  },
]
