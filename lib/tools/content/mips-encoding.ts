import type { ToolSection } from "../registry.ts"

export const mipsEncodingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Codifica un programa **MIPS64 en palabras de 32 bits** (formatos R, I y J), enseñando cada campo, y desensambla una palabra en hexadecimal. Calcula el **destino de los saltos** (relativo al $PC+4$) y de $j$ (pseudodirecto), la dirección efectiva de cargas y almacenamientos y las **señales de control del camino de datos monociclo** de cada tipo de instrucción.`,
  },
  {
    title: "Fórmulas",
    body: `$$\\text{R: }op_6\\,rs_5\\,rt_5\\,rd_5\\,sa_5\\,func_6\\qquad \\text{I: }op_6\\,rs_5\\,rt_5\\,imm_{16}\\qquad \\text{J: }op_6\\,imm_{26}$$

Destino de un salto condicional: $PC+4+4\\cdot imm$ (con $imm$ en complemento a 2). Destino de $j$: $PC[63{:}28]\\,\\Vert\\,imm_{26}\\cdot 4$. Dirección efectiva: $rs+imm$ con el inmediato extendido en signo.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `\`ld r2, 8(r3)\` es de formato I: $op=110111_2$ (\`ld\`), $rs=3$ (la base), $rt=2$ (el destino) e $imm=8$:

$$110111\\;00011\\;00010\\;0000000000001000_2=\\texttt{DC620008}_{16}$$

Las palabras de esta herramienta se han contrastado con el ensamblador de LLVM para MIPS64 (\`dmul\` y \`ddiv\` con la codificación de MIPS64r6, que es la de los apuntes).`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de codificación de instrucciones y de saltos: comprueba la palabra, el destino y los campos. Un salto a una etiqueta calcula solo el desplazamiento en instrucciones; la dirección inicial del programa decide el destino absoluto que ves en los cálculos.`,
  },
]
