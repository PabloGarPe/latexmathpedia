import type { ToolSection } from "../registry.ts"

export const pageReplacementContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Simula la memoria virtual con una cadena de referencias a páginas y un número fijo de marcos. Con **FIFO, LRU, óptimo o reloj** muestra, tras cada referencia, qué página hay en cada marco, si hubo **fallo de página** y cuál se expulsa, y compara los cuatro algoritmos con los mismos datos.`,
  },
  {
    title: "Cómo elige la víctima cada algoritmo",
    body: `- **FIFO**: la página que lleva más tiempo cargada. Puede dar la **anomalía de Belady**: con más marcos, más fallos.
- **LRU**: la que hace más tiempo que no se usa. Es un algoritmo de pila, así que nunca sufre la anomalía.
- **Óptimo**: la que tardará más en volver a pedirse (o no se pedirá más). Necesita conocer el futuro; sirve de cota inferior de fallos.
- **Reloj** (segunda oportunidad): la manecilla recorre los marcos; si el bit de uso es 1 lo pone a 0 y sigue, y si es 0 expulsa esa página. Un acierto pone el bit a 1.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `La cadena $7,0,1,2,0,3,0,4,2,3,0,3,2,1,2,0,1,7,0,1$ con 3 marcos da **15** fallos con FIFO, **12** con LRU y **9** con el óptimo. Con $1,2,3,4,1,2,5,1,2,3,4,5$ y FIFO, 3 marcos dan 9 fallos y 4 marcos dan 10 (Belady).`,
  },
  {
    title: "Convenios",
    body: `Una página que entra ocupa el marco libre más bajo; cuando no hay, el de la víctima, de modo que los marcos no se desplazan. Si varias páginas empatan en el óptimo (ninguna se vuelve a usar), se expulsa la que lleva más tiempo cargada. La tasa de fallos es fallos entre referencias.`,
  },
]
