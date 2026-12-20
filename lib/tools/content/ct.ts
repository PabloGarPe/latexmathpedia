import type { ToolSection } from "../registry.ts"

export const ctContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Ensambla un programa del **Computador Teórico** (CT), lo ejecuta instrucción a instrucción y enseña los registros, los indicadores, la memoria y la pila, la **pantalla** de 15 × 8 caracteres y, para cada instrucción, las **señales de control de la micromáquina** ciclo a ciclo (búsqueda y ejecución).`,
  },
  {
    title: "Fórmulas",
    body: `El CT tiene palabras de 16 bits, ocho registros $r_0\\dots r_7$ (con $r_7$ como puntero de pila, que **decrece** al apilar), PC, MAR, MDR, IR y el registro de estado $SR=ZCOS$ más el bit IF.

Las instrucciones ocupan una palabra: 5 bits de código y campos de 3 bits para los registros o 8 bits de valor. En los saltos el desplazamiento es relativo al PC **ya incrementado**:

$$PC_{\\text{nuevo}}=PC+1+\\text{desplazamiento}\\qquad(\\text{JMP}\\ {-1}\\ \\text{es un bucle infinito})$$

La búsqueda siempre son 3 pasos: $PC\\to MAR$ y lectura mientras la ALU calcula $PC+1$; $PC+1\\to PC$; y $MDR\\to IR$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `\`SUB r0, r1, r2\` se codifica como \`01001 000 001 010 00\` = \`4828h\`. Su micromáquina, tras los tres pasos de búsqueda, es:

1. \`R1-IB, IB-TMPE\`
2. \`R2-IB, SUB, ALU-TMPS, ALU-SR\`
3. \`TMPS-IB, IB-R0, FIN\`

Con $r_1=\\text{AB65}_{16}$ y $r_2=\\text{72CC}_{16}$ el resultado es $3899_{16}$ y los indicadores $ZCOS=0010$ (desbordamiento, porque se resta un positivo a un negativo y sale positivo).`,
  },
  {
    title: "Cuándo usarla",
    body: `Para ejecutar los programas de ensamblador de los ejercicios (bucles, pila, procedimientos, texto en pantalla, teclado con interrupciones) y ver qué pasa en la CPU. Cuidado con dos cosas: los apuntes **no traen la tabla de codificación completa** —los códigos marcados con ≈ en la tabla de codificación están deducidos— y de las instrucciones que no desarrollan (MOVL, PUSH, CALL…) las señales siguen las mismas reglas pero son orientativas, y la herramienta lo avisa.`,
  },
]
