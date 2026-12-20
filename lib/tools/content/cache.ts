import type { ToolSection } from "../registry.ts"

export const cacheContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Parte una dirección en **etiqueta, índice y desplazamiento** según la caché que definas y **simula** una secuencia de accesos, indicando aciertos, fallos, expulsiones y el contenido final, con reemplazo LRU o FIFO.

Con \`E:\` delante de una dirección (\`E:0x4D\`) es una **escritura**: elige entre escritura **directa** (write-through) y **diferida** (write-back, con el bit de modificado), con o sin asignación en el fallo de escritura, y verás el tráfico con la memoria y el **tiempo medio de acceso**.`,
  },
  {
    title: "Fórmulas",
    body: `Con bloques de $B$ bytes, $L=C/B$ líneas y $v$ vías:

$$S=\\frac{L}{v},\\qquad d=\\log_2 B,\\qquad i=\\log_2 S,\\qquad t=n-i-d$$

El bloque de la dirección $A$ es $\\lfloor A/B\\rfloor$; va al conjunto $\\lfloor A/B\\rfloor \\bmod S$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Direcciones de 16 bits, caché de 64 bytes, bloques de 16 y correspondencia directa: 4 líneas, $d=4$, $i=2$ y $t=10$. Las direcciones $\\texttt{0x00}$ y $\\texttt{0x40}$ caen en el conjunto 0 con etiquetas distintas, así que se expulsan una a otra: es un fallo por **conflicto**.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de jerarquía de memoria de Arquitectura de Computadores. Prueba la misma secuencia con más vías y verás desaparecer los fallos por conflicto; los fallos por primer acceso no se pueden evitar sin prebúsqueda.`,
  },
]
