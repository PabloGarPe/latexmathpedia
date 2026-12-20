import type { ToolSection } from "../registry.ts"

export const virtualMemoryContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Traduce **direcciones virtuales a físicas** con paginación por demanda y TLB, y cuenta los **aciertos de TLB, los fallos de página y las escrituras de páginas sucias a disco**, con reemplazo LRU o FIFO. Para cada acceso enseña el número de página, el desplazamiento, si acierta la TLB, si hay fallo de página, el marco y qué página se expulsa.

También da el **tiempo efectivo de acceso** con la tasa de aciertos medida, las referencias a memoria de una traducción **anidada** (máquina virtual) y la condición para que una caché virtual con etiqueta física no tenga sinónimos.`,
  },
  {
    title: "Fórmulas",
    body: `Con páginas de $2^d$ bytes, direcciones virtuales de $v$ bits y físicas de $p$ bits:

$$\\text{páginas}=2^{v-d},\\qquad \\text{marcos}=2^{p-d},\\qquad \\text{dir. física}=\\text{marco}\\cdot 2^d+\\text{desplazamiento}$$

Tiempo efectivo con TLB y $n$ niveles de tabla: acierto $t_{TLB}+t_M$; fallo $t_{TLB}+n\\,t_M+t_M$. Con tablas anidadas de $g$ y $h$ niveles, un fallo de TLB cuesta $(g+1)(h+1)-1$ referencias. La caché V/P evita sinónimos si $\\text{página}\\ge\\text{tamaño de caché}/\\text{vías}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Direcciones virtuales de 32 bits, páginas de 4 KiB y memoria física de 20 bits: el desplazamiento tiene 12 bits, hay $2^{20}$ páginas y $2^8$ marcos. Si la página $\\texttt{80001}_{16}$ está en el marco $\\texttt{02}_{16}$, la dirección $\\texttt{800015AB}_{16}$ se traduce a $\\texttt{025AB}_{16}$: el marco sustituye al número de página y el desplazamiento se queda igual.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de memoria virtual del tema 3: comprueba qué accesos fallan y qué página se expulsa con LRU o FIFO, y cuánto se ahorra con la TLB. Pon \`E:\` delante de una dirección para que sea una escritura y su página quede sucia.`,
  },
]
