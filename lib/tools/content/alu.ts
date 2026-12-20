import type { ToolSection } from "../registry.ts"

export const aluContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Simula la **ALU de $n$ bits** de Sistemas Digitales: AND, OR, XOR, suma y resta de dos palabras, con las señales de control (OP1, OP0, Cin y Comp-1), el acarreo de cada etapa del sumador en cascada y los indicadores **ZF, CF, OF y SF**.`,
  },
  {
    title: "Fórmulas",
    body: `Cada etapa es un sumador completo: $s_i=a_i\\oplus b_i\\oplus c_i$ y $c_{i+1}=a_ib_i+c_i(a_i\\oplus b_i)$.

La resta es una suma con el complemento a 1 de $B$ y acarreo de entrada 1: $A-B=A+\\bar B+1$.

$$ZF=\\overline{r_{n-1}+\\dots+r_0},\\qquad SF=r_{n-1},\\qquad OF=c_{n-1}\\oplus c_n$$

$CF$ es el acarreo de salida en la suma y su **negado** en la resta (equivale a un préstamo: vale 1 si el sustraendo es mayor). Las operaciones lógicas dejan $CF=OF=0$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con 16 bits, $1234_{16}-5678_{16}$: como $5678_{16}>1234_{16}$ el resultado es negativo, $-4444_{16}=\\text{BBBC}_{16}$ en complemento a 2.

- ZF = 0 (no es cero) y SF = 1 (bit de signo a 1).
- CF = 1: hay préstamo, porque el sustraendo es mayor.
- OF = 0: no se sale del rango de los enteros con signo.

El registro de estado queda $ZCOS=0101$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar a mano los ejercicios de la ALU y del tema de la CPU: qué valen los indicadores tras una suma, una resta o un \`CMP\`. Recuerda que **CF habla de números sin signo y OF de números con signo**: la misma resta puede tener uno, otro, los dos o ninguno.`,
  },
]
