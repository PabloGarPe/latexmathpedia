import type { ToolSection } from "../registry.ts"

export const contiguousContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Simula la **asignación contigua de memoria** con huecos: una secuencia de peticiones y liberaciones con **primer ajuste, mejor ajuste, peor ajuste o siguiente ajuste**. Dibuja la memoria a escala en cada operación y mide la **fragmentación externa** (memoria libre repartida en huecos demasiado pequeños) y la **interna** (lo que sobra dentro de un bloque reservado).`,
  },
  {
    title: "Cómo elige el hueco cada algoritmo",
    body: `- **Primer ajuste**: el primer hueco, por direcciones, donde cabe la petición.
- **Mejor ajuste**: el hueco más pequeño donde cabe (deja el resto más pequeño).
- **Peor ajuste**: el hueco más grande (deja el resto más aprovechable).
- **Siguiente ajuste**: como el primero, pero empezando a buscar donde terminó la última asignación y dando la vuelta al llegar al final.

Al liberar, los huecos vecinos se juntan.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Huecos de 100, 500, 200, 300 y 600 y peticiones de 212, 417, 112 y 426. Con **primer ajuste**: 212 va al de 500, 417 al de 600, 112 al resto del de 500 y 426 **no cabe**. Con **mejor ajuste** caben las cuatro (300, 500, 200 y 600). Con **peor ajuste** 426 no cabe, igual que en el primer ajuste.`,
  },
  {
    title: "Fragmentación",
    body: `Con $L$ el total libre y $H$ el hueco mayor, la fragmentación externa es $L-H$: lo que está libre pero no se puede usar para una petición de más de $H$. La interna es, para cada bloque, el tamaño reservado menos el pedido; aparece cuando las peticiones se redondean a una **unidad de asignación**. Con «x50» en la memoria inicial se marca un bloque ocupado por otro que no cambia.`,
  },
]
