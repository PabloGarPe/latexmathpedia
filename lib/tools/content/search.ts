import type { ToolSection } from "../registry.ts"

export const searchContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Un **simulador de búsqueda lineal y binaria**: escribes un array y el valor que quieres localizar, y la herramienta recorre el array **comparación a comparación**, marcando la posición que se compara, lo que ya se ha descartado y, al final, si el valor **está o no** y en qué posición. Cuenta las comparaciones y las contrasta con el máximo posible para ese tamaño.

La búsqueda binaria exige un array **ordenado**: si no lo está, la herramienta lo ordena antes y te lo dice.`,
  },
  {
    title: "Cómo funcionan",
    body: `**Búsqueda lineal (secuencial).** Se compara el valor con cada elemento, de izquierda a derecha, hasta encontrarlo o llegar al final. En el peor caso hace $n$ comparaciones: $O(n)$. Vale con cualquier array.

**Búsqueda binaria.** Con el array ordenado, se mantiene un tramo candidato $[\\text{bajo},\\text{alto}]$ y se compara con la posición central $m=\\lfloor(\\text{bajo}+\\text{alto})/2\\rfloor$:

- si $a_m=x$, se ha encontrado;
- si $a_m<x$, se descarta la mitad izquierda: $\\text{bajo}=m+1$;
- si $a_m>x$, se descarta la derecha: $\\text{alto}=m-1$.

El tramo se **reduce a la mitad** en cada paso y se acaba cuando es vacío, así que hace como mucho $\\lfloor\\log_2 n\\rfloor+1$ comparaciones: $O(\\log n)$. La recurrencia del coste es $T(n)=T(n/2)+1$, que el [teorema maestro](/herramientas/recurrencias-teorema-maestro) resuelve en $\\Theta(\\log n)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Buscar $23$ en $[2,5,8,12,16,23,38,56,72,91]$ ($n=10$, posiciones $0$ a $9$):

| Paso | Tramo | Centro $m$ | $a_m$ | Decisión |
| --- | --- | --- | --- | --- |
| 1 | $0$–$9$ | $4$ | $16$ | $16<23$: descartar la izquierda |
| 2 | $5$–$9$ | $7$ | $56$ | $56>23$: descartar la derecha |
| 3 | $5$–$6$ | $5$ | $23$ | encontrado en la posición $5$ |

Hacen falta **3 comparaciones**, frente a las $6$ de la búsqueda lineal (que compara con $2,5,8,12,16,23$). Y el máximo posible con $n=10$ es $\\lfloor\\log_2 10\\rfloor+1=4$ en la binaria y $10$ en la lineal. Con $n=1\\,000\\,000$, la lineal puede necesitar un millón de comparaciones y la binaria, como mucho $20$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar los ejercicios de **búsqueda** de Algoritmia y de Metodología de la Programación: qué posiciones se comparan, cuántas veces y por qué la binaria es tan rápida. La condición es que el array esté ordenado: si solo vas a buscar una vez, ordenar primero ($O(n\\log n)$) no compensa y la lineal es suficiente; si vas a buscar muchas veces, ordenar una vez y usar la binaria sí.

Mira cómo se ordena con la [simulación de algoritmos de ordenación](/herramientas/algoritmos-de-ordenacion) y, para una estructura que busca en $O(1)$ en media, las [tablas hash](/herramientas/tablas-hash).`,
  },
]
