import type { ToolSection } from "../registry.ts"

export const blockCodeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `A partir de una lista de palabras de la misma longitud calcula la **distancia mínima** del código, cuántos errores **detecta** y **corrige** y si es **perfecto**. Con una palabra recibida, la compara con todas y elige la más próxima; si hay empate, lo dice.

La otra opción comprueba un **ISBN-10**, o calcula su dígito de control, y enseña la suma.`,
  },
  {
    title: "Cómo funciona",
    body: `**Distancia de Hamming.** $d(x,y)$ es el número de posiciones en que difieren $x$ e $y$. Cumple las propiedades de una métrica.

**Distancia mínima.** Es la menor distancia $d$ entre dos palabras distintas del código.

- Detecta $t$ errores si $d\\ge t+1$: con tan pocos cambios no se llega a otra palabra del código.
- Corrige $t$ errores si $d\\ge2t+1$: las bolas de radio $t$ centradas en las palabras no se cortan.

**Código perfecto.** Lo es si esas bolas llenan todo el espacio. Con un alfabeto de $q$ símbolos, cada bola tiene $\\sum_{i=0}^t\\binom ni(q-1)^i$ palabras.

**ISBN-10.** Son las palabras $x_1\\dots x_{10}$ con $10x_1+9x_2+\\dots+x_{10}\\equiv0\\pmod{11}$. El último símbolo puede valer 10 y se escribe X.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**Código** $\\{00000,\\,01101,\\,10110,\\,11011\\}$. La distancia mínima es 3: detecta 2 errores y corrige 1. Si llega $11111$, las distancias a las cuatro palabras son 5, 2, 2 y 1, así que se descodifica como $11011$.

Cada bola de radio 1 tiene $1+5=6$ palabras. Las cuatro ocupan 24 de las 32 posibles: no es perfecto. El de repetición $\\{000,111\\}$ sí lo es, porque $2\\cdot4=8$.

**ISBN** 0-306-40615-?: la suma de las nueve primeras cifras por sus pesos es $27+42+24+24+3+10=130=11\\cdot11+9$. Faltan 2 para el siguiente múltiplo de 11, y ese es el dígito de control.`,
  },
]
