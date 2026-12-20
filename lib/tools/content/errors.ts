import type { ToolSection } from "../registry.ts"

export const errorsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Cuatro formas de proteger un mensaje frente a errores de transmisión: el **bit de paridad**, la **suma de comprobación** de Internet (la de las cabeceras IPv4, UDP y TCP), el **CRC** por división módulo 2 y el **código de Hamming**, que además corrige. Puedes invertir un bit para ver si el receptor lo detecta.`,
  },
  {
    title: "Fórmulas",
    body: `**Paridad par**: el bit añadido hace que el número de unos sea par.

**Suma de comprobación**: se suman las palabras de 16 bits en complemento a 1 (el acarreo se suma de vuelta) y se complementa. El receptor suma todo, campo incluido: debe salir $\\text{FFFF}_{16}$.

**CRC**: se añaden $r$ ceros a los datos, con $r=\\text{grado}\\,G(x)$, se divide módulo 2 entre el generador y el resto se pone en lugar de esos ceros.

**Hamming**: con $m$ bits de datos hacen falta $r$ bits de paridad tales que $2^r\\ge m+r+1$. El bit de paridad $2^k$ vigila las posiciones cuyo número en binario tiene el bit $k$ a 1; al recibir, el **síndrome** (suma de los que fallan) es la posición del bit erróneo.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**CRC** con datos $1101011011$ y generador $10011$ ($x^4+x+1$): la división da el resto $1110$ y se transmite $11010110111110$. Al dividir lo recibido el resto es $0000$; si se invierte cualquier bit, el resto deja de ser cero.

**Hamming** con los datos $1011$: hacen falta 3 bits de paridad, en las posiciones 1, 2 y 4. Con paridad par salen $p_1=0$, $p_2=1$ y $p_4=0$, y la palabra es $0110011$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En el tema de la capa de enlace (detección y corrección de errores, CRC de la trama Ethernet) y para comprobar la suma de la cabecera de un datagrama IP. El CRC-32 que aparece al final es el **real** de Ethernet (valor inicial FFFFFFFFh, bits en orden inverso y resultado complementado); la división «de libro» de la tabla es la misma operación sin esos detalles de implementación.`,
  },
]
