import type { ToolSection } from "../registry.ts"

export const superscalarContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Planifica un programa MIPS64 en un procesador **superescalar de emisión en orden** de anchura $W$: cuántos ciclos tarda, en qué ciclo y ranura se emite cada instrucción y por qué se retrasa (dependencia de datos, falta de unidad u orden). Compara con el escalar.`,
  },
  {
    title: "Modelo",
    body: `Cada ciclo se emiten hasta $W$ instrucciones **en el orden del programa**. Una instrucción se emite cuando sus operandos están listos (con reenvío, el ciclo de emisión del productor más su latencia), no hay una escritura pendiente en su destino (WAW) y queda hueco en su unidad (puertos de memoria, ALU de enteros, coma flotante, un salto por ciclo). Una detenida **frena a todas las siguientes**, que es lo que diferencia la emisión en orden de la fuera de orden. Los saltos se siguen de verdad con predicción perfecta. El rendimiento es el $\\mathrm{IPC}=N/\\text{ciclos}$, siempre $\\le W$.

Es un modelo simplificado de apuntes: no hay ventana de instrucciones, renombrado ni especulación.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $W=2$ y latencia de carga $2$: \`ld r1,0(r2)\` sale en el ciclo 1, \`dadd r3,r1,r4\` depende de $r1$ y sale en el 3, y la siguiente independiente, aunque pudiera salir antes, espera a la anterior por la emisión en orden.`,
  },
]
