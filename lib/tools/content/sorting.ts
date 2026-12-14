import type { ToolSection } from "../registry.ts"

export const sortingContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Un **simulador de algoritmos de ordenación**: eliges entre **burbuja, selección, inserción, mergesort, quicksort y heapsort**, escribes los datos y los ves ordenarse **paso a paso**, con barras cuyo color dice qué ocurre (se comparan, pivote, ya en su sitio). Puedes reproducirlo con una velocidad a tu gusto, avanzar y retroceder paso a paso o saltar a cualquier momento.

En cada paso la herramienta cuenta las **comparaciones, los intercambios y las escrituras**, y al final compara el coste de los seis algoritmos **con los mismos datos**, para ver en qué se diferencian de verdad.`,
  },
  {
    title: "Los seis algoritmos",
    body: `| Algoritmo | Idea | Peor caso | Mejor caso | Estable |
| --- | --- | --- | --- | --- |
| **Burbuja** | Intercambia vecinos desordenados; en cada pasada el mayor «sube» al final. Para si una pasada no intercambia nada | $O(n^2)$ | $O(n)$ | Sí |
| **Selección** | Busca el mínimo del resto y lo lleva a su sitio | $O(n^2)$ | $O(n^2)$ | No |
| **Inserción** | Inserta cada elemento en la parte ya ordenada, desplazando los mayores | $O(n^2)$ | $O(n)$ | Sí |
| **Mergesort** | Divide en mitades, ordena cada una y las **mezcla** | $O(n\\log n)$ | $O(n\\log n)$ | Sí |
| **Quicksort** | Elige un **pivote**, deja a su izquierda los menores y a su derecha los mayores y repite en cada lado | $O(n^2)$ | $O(n\\log n)$ | No |
| **Heapsort** | Construye un montículo de máximos y extrae el máximo una y otra vez | $O(n\\log n)$ | $O(n\\log n)$ | No |

Aquí el quicksort usa como pivote el **último elemento** y la partición de Lomuto, así que su peor caso es un array **ya ordenado**: con $n(n-1)/2$ comparaciones. La inserción está implementada con intercambios de vecinos (el número de comparaciones es el de siempre). Una ordenación es **estable** si mantiene el orden relativo de los elementos iguales.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con los datos $[5,2,9,1,7,3,8,6,4]$ ($n=9$), el coste hasta el final es:

| Algoritmo | Comparaciones | Intercambios | Escrituras |
| --- | --- | --- | --- |
| Burbuja | 33 | 17 | 0 |
| Selección | 36 | 7 | 0 |
| Inserción | 23 | 17 | 0 |
| Mergesort | 21 | 0 | 29 |
| Quicksort | 19 | 9 | 0 |
| Heapsort | 30 | 21 | 0 |

La selección hace siempre $n(n-1)/2=36$ comparaciones, pero muy pocos intercambios (a lo sumo $n-1$). Los intercambios de burbuja e inserción son iguales (17) porque ambos hacen tantos intercambios de vecinos como **inversiones** tiene el array: pares $(i<j)$ con $a_i>a_j$. Con los datos ya ordenados la burbuja y la inserción hacen solo $n-1$ comparaciones; al revés, $n(n-1)/2$.`,
  },
  {
    title: "Cuándo usarlo",
    body: `Para estudiar la **complejidad de la ordenación** de Algoritmia y de Metodología de la Programación comprobando a mano cuántas comparaciones e intercambios hace cada método, y para ver cómo cambia el coste con datos ordenados, al revés o con repetidos. El coste de mergesort y heapsort crece como $n\\log n$ y el de los demás como $n^2$: con $n=1000$ son unas $10\\,000$ frente a $500\\,000$ operaciones.

Para localizar un valor en un array ya ordenado, usa la [búsqueda lineal y binaria](/herramientas/busqueda-lineal-y-binaria); para ver el heapsort por dentro, el [montículo binario](/herramientas/monticulo-binario); y para comparar órdenes de crecimiento, las [recurrencias y el teorema maestro](/herramientas/recurrencias-teorema-maestro).`,
  },
]
