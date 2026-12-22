import type { ToolSection } from "../registry.ts"

export const threadsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Enumera **todos los intercalados** posibles de varios hilos que incrementan una misma variable compartida \`x\` y dice qué valores finales pueden salir y en cuántos intercalados aparece cada uno.`,
  },
  {
    title: "Por qué se pierden incrementos",
    body: `La instrucción \`x++\` no es atómica: son dos pasos, **leer** \`x\` en una copia local y **escribir** \`copia + 1\`. Si dos hilos leen el mismo valor antes de que cualquiera escriba, un incremento se pierde. Con $T$ hilos de $k$ incrementos hay $\\dfrac{(2kT)!}{((2k)!)^T}$ intercalados, y el resultado va de $k$ (los hilos se pisan al máximo) a $kT$ (cuando no hay interferencia). Con **exclusión mutua** (\`synchronized\`, un monitor o una variable atómica) cada \`x++\` es indivisible y el único resultado es $kT$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con 2 hilos y 1 incremento cada uno hay $\\binom42=6$ intercalados: en 2 el resultado es $x=2$ (un hilo termina antes de que empiece el otro) y en los otros 4 es $x=1$ (los dos leen $0$).`,
  },
]
