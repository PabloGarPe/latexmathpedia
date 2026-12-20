import type { ToolSection } from "../registry.ts"

export const mipsPipelineContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dibuja el **cronograma del cauce de MIPS64** (IF, ID, EX, MEM, WB) de un programa, ejecutándolo de verdad para seguir los saltos, y cuenta los **ciclos, el CPI y las detenciones** por dependencias de datos, por recursos y de control. Admite rutas de reenvío, evaluación de saltos en MEM o en ID, predicción (siempre no tomado o dinámica de 2 bits con BHT), unidades de multiplicación y de coma flotante multiciclo, excepciones precisas y renombrado de registros.

Además lista las **dependencias RAW, WAR y WAW**, las rutas de reenvío que se activan, el estado final de la BHT y los registros renombrados, y qué aporta cada mejora al quitarla.`,
  },
  {
    title: "Fórmulas",
    body: `Con el cauce básico, $n$ instrucciones y $d$ ciclos de detención, el programa tarda $4+d+n$ ciclos. **Esa regla solo vale para el cauce básico**: con unidades multiciclo la última instrucción puede terminar más tarde.

$$\\text{CPI}=\\frac{\\text{ciclos}}{n},\\qquad \\text{CPI}_{\\text{sin transitorio}}=\\frac{\\text{ciclos}-4}{n}$$

Convenciones del curso: el banco de registros se escribe en la primera mitad de WB y se lee en la segunda de ID, así que sin reenvío un consumidor puede estar en ID el ciclo del WB del productor (RAW adyacente: 2 detenciones). Con reenvío, el dato sale de EX (no si es una carga) o de MEM y se espera en EX. Un salto se resuelve en MEM (3 ciclos perdidos) o en ID (1). Una etapa repetida en el cronograma es una detención.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con una unidad \`dmul\` no segmentada de 4 ciclos y terminación fuera de orden:

\`\`\`
dmul r2, r5, r6
xor  r1, r10, r3
dmul r4, r6, r8
ld   r3, 100(r2)
\`\`\`

El segundo \`dmul\` espera **2 ciclos por recurso** (la unidad está ocupada) y el \`ld\` espera **1 ciclo por RAW** en $r2$. Son 12 ciclos y $\\text{CPI}=(12-4)/4=2$. El \`xor\` pasa por delante del primer \`dmul\`: se ejecuta fuera de orden.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar los cronogramas de los ejercicios de segmentación de Arquitectura de Computadores: pon el programa, marca las mejoras que da el enunciado y compara con tu cronograma a mano. La tabla «Qué aporta cada mejora» responde a los «¿cuántos ciclos se ahorran con…?».

Los registros iniciales solo importan si el programa tiene saltos (por ejemplo \`r1=2\` para un bucle).`,
  },
]
