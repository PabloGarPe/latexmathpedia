import type { ToolSection } from "../registry.ts"

export const avlContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Un **visualizador de árboles AVL**: escribes una secuencia de **inserciones y borrados** y la herramienta construye el árbol operación a operación, **nombrando cada rotación** que hace para mantenerlo equilibrado. Con los controles de paso (o pulsando una operación) ves el árbol tras cada una, con el **factor de equilibrio** bajo cada nodo, las claves que han intervenido y el recuento de rotaciones.

Un árbol AVL es un árbol binario de búsqueda en el que, para **todo** nodo, las alturas de sus dos subárboles difieren como mucho en 1. Eso garantiza una altura $O(\\log n)$ y, con ella, búsquedas, inserciones y borrados en tiempo $O(\\log n)$.`,
  },
  {
    title: "Factor de equilibrio y rotaciones",
    body: `El **factor de equilibrio** de un nodo es $FE = h(\\text{izq}) - h(\\text{der})$. Es válido si vale $-1$, $0$ o $1$. Tras insertar o borrar, se recorre el camino de vuelta hacia la raíz y, en el primer nodo con $|FE|=2$, se reequilibra según el caso:

| Caso | Se da cuando | Arreglo |
| --- | --- | --- |
| **LL** (izquierda-izquierda) | $FE=+2$ y el hijo izquierdo tiene $FE\\ge 0$ | rotación simple a la derecha |
| **RR** (derecha-derecha) | $FE=-2$ y el hijo derecho tiene $FE\\le 0$ | rotación simple a la izquierda |
| **LR** (izquierda-derecha) | $FE=+2$ y el hijo izquierdo tiene $FE<0$ | rotación izquierda en el hijo y derecha en el nodo |
| **RL** (derecha-izquierda) | $FE=-2$ y el hijo derecho tiene $FE>0$ | rotación derecha en el hijo e izquierda en el nodo |

Una inserción necesita **como mucho una rotación** (simple o doble) para reequilibrar todo el árbol. Un borrado puede necesitar una por cada nivel hasta la raíz. En el borrado de un nodo con dos hijos se usa su **sucesor en inorden** (el mínimo de su subárbol derecho); y cuando el hijo tiene $FE=0$ la rotación es simple (caso que solo ocurre al borrar).`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Inserta $10, 20, 30, 40, 50, 25$ y borra $40$:

1. $10$, $20$: sin rotaciones (el árbol es $10\\to 20$).
2. $30$: el nodo $10$ queda con $FE=-2$ y su hijo derecho $20$ con $FE=-1$: caso **RR**, **rotación simple a la izquierda** en $10$. Raíz $20$ con hijos $10$ y $30$.
3. $40$: sin rotación. $50$: el nodo $30$ queda con $FE=-2$ (RR) y se hace una rotación simple a la izquierda en $30$: el árbol es $20(10,\\,40(30,\\,50))$.
4. $25$: baja por $20\\to 40\\to 30$ y queda a la izquierda de $30$. Ahora $20$ tiene $FE=-2$ y su hijo derecho $40$ tiene $FE=+1$: caso **RL**, **rotación doble** (derecha en $40$ e izquierda en $20$). Queda $30(20(10,\\,25),\\,40(-,\\,50))$.
5. Borrar $40$: tiene un solo hijo ($50$), que lo sustituye. Todos los factores siguen entre $-1$ y $1$: sin rotación. Resultado: $30(20(10,25),\\,50)$.

En total hay dos rotaciones simples y una doble (cuatro rotaciones elementales), y la altura final es 3 con 5 nodos.`,
  },
  {
    title: "Cuándo usarlo",
    body: `Para comprobar a mano los ejercicios de **Estructuras de Datos** y **Algoritmia** sobre árboles equilibrados: ver en qué nodo se rompe el equilibrio, qué rotación toca y cómo queda el árbol. La altura de un AVL con $n$ nodos nunca pasa de $1{,}44\\,\\log_2(n+2)$.

Comparado con el [árbol rojinegro](/herramientas/arbol-rojinegro), el AVL está **más equilibrado** (búsquedas algo más rápidas) pero hace **más rotaciones** al borrar. Si necesitas una cola de prioridad en vez de un diccionario, mira el [montículo binario](/herramientas/monticulo-binario).`,
  },
]
