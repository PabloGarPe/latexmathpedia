import type { ToolSection } from "../registry.ts"

export const signedIntegerContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Representa un entero con $n$ bits en **signo y magnitud**, **complemento a 1**, **complemento a 2** y **exceso a K**, con sus rangos. También interpreta una palabra de bits y suma en complemento a 2 detectando el desbordamiento.`,
  },
  {
    title: "Fórmulas",
    body: `| Convenio | Rango con $n$ bits |
|---|---|
| Signo y magnitud, C1 | $[-(2^{n-1}-1),\\;2^{n-1}-1]$ |
| Complemento a 2 | $[-2^{n-1},\\;2^{n-1}-1]$ |
| Exceso a $K$ | $[-K,\\;2^n-1-K]$ |

En C2, $-x$ se obtiene invirtiendo los bits de $x$ y sumando 1.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$-5$ con 8 bits, partiendo de $5=00000101$:

- Signo y magnitud: $10000101$.
- Complemento a 1: $11111010$.
- Complemento a 2: $11111011$.
- Exceso a 127: $-5+127=122=01111010$.`,
  },
  {
    title: "Cuándo usarla",
    body: `El complemento a 2 es el que usan los procesadores: un solo cero y la misma circuitería para sumar y restar. Hay desbordamiento cuando el acarreo que entra en el bit de signo es distinto del que sale; dicho de otro modo, al sumar dos números del mismo signo sale uno del contrario.`,
  },
]
