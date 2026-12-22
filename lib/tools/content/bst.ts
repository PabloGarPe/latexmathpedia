import type { ToolSection } from "../registry.ts"

export const bstContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Construye un **árbol binario de búsqueda** insertando y borrando claves paso a paso, dibuja el árbol tras cada operación y calcula sus medidas: recorridos, altura, **longitud de camino interno y externo** y de qué tipo de árbol se trata (lleno, completo, degenerado, perfectamente equilibrado, AVL, de altura mínima).

En un árbol de búsqueda, para cada nodo todas las claves del subárbol izquierdo son menores y las del derecho, mayores.`,
  },
  {
    title: "Cómo funciona",
    body: `**Insertar.** Se baja desde la raíz comparando: a la izquierda si la clave es menor y a la derecha si es mayor, hasta llegar a un hueco. **Borrar** tiene tres casos: sin hijos, se quita; con un hijo, el hijo ocupa su lugar; con dos hijos, se copia en su lugar el **máximo del subárbol izquierdo** (o el mínimo del derecho, a elegir) y se borra ese nodo.

**Medidas.** Con la raíz en el nivel 1 y $n_i$ nodos en el nivel $i$, $\\text{LCI}=\\sum_i n_i\\cdot i$ y $\\text{LCI}_m=\\text{LCI}/n$. Para la **longitud de camino externo** se añade un nodo especial en cada rama vacía (hay $n+1$) y $\\text{LCE}$ suma sus niveles. Un árbol de $n$ nodos necesita al menos $\\lceil\\log_2(n+1)\\rceil$ niveles, y un AVL tiene como mucho la altura $h$ más grande con $N(h)\\le n$, donde $N(h)=N(h-1)+N(h-2)+1$ es el número mínimo de nodos del **árbol de Fibonacci** de altura $h$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Insertando 50, 30, 70, 20, 40, 60, 80 sale el árbol lleno de 3 niveles: $n_1=1$, $n_2=2$, $n_3=4$ y $\\text{LCI}=1+4+12=17$. Si se borra 50 (dos hijos), el máximo de su subárbol izquierdo es 40: la raíz pasa a ser 40 y el nodo 40 antiguo desaparece. Insertar 1, 2, 3, 4, 5 en ese orden da un árbol **degenerado** de 5 niveles, que se comporta como una lista.`,
  },
  {
    title: "Cuándo usarlo",
    body: `Para comprobar a mano los ejercicios de árboles de Estructura de Datos: el orden de los recorridos, el árbol que resulta de una secuencia de inserciones y borrados, el LCI de un árbol y si es un APE o un AVL. Los apuntes dan la altura mínima como $\\log_2 n$; el valor exacto en niveles es $\\lceil\\log_2(n+1)\\rceil$.`,
  },
]
