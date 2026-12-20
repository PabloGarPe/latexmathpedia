import type { ToolSection } from "../registry.ts"

export const charactersContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Para cada carácter da su código **ASCII** (7 bits, 0–127), **ISO 8859-1** (un byte, 0–255), su punto de código **Unicode** y los bytes que ocupa en **UTF-8** y en **UTF-16** (little y big endian). Acepta texto o puntos de código escritos como \`U+20AC\`.`,
  },
  {
    title: "Fórmulas",
    body: `UTF-8 reparte los bits del punto de código en una plantilla de 1 a 4 bytes:

| Rango | Bytes | Plantilla |
|---|---|---|
| U+0000 – U+007F | 1 | \`0xxxxxxx\` |
| U+0080 – U+07FF | 2 | \`110xxxxx 10xxxxxx\` |
| U+0800 – U+FFFF | 3 | \`1110xxxx 10xxxxxx 10xxxxxx\` |
| U+10000 – U+10FFFF | 4 | \`11110xxx 10xxxxxx 10xxxxxx 10xxxxxx\` |

UTF-16 usa una unidad de 2 bytes hasta U+FFFF y, por encima, un **par subrogado** de dos unidades. En ASCII las letras mayúsculas y minúsculas solo se diferencian en el bit 5 (valor 32).`,
  },
  {
    title: "Ejemplo resuelto",
    body: `La «ñ» es U+00F1: en ISO 8859-1 es el byte F1, en UTF-8 son dos bytes (\`C3 B1\`) y en UTF-16 son \`F1 00\` (LE) o \`00 F1\` (BE).

El «€» es U+20AC y no existe en ISO 8859-1. En binario $0010\\,0000\\,1010\\,1100$ cabe en la plantilla de tres bytes: \`1110 0010\`, \`10 000010\`, \`10 101100\`, es decir, \`E2 82 AC\`.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para pasar de una cadena a los bytes que se guardan o transmiten, y para ver por qué un texto ocupa distinto según la codificación: ASCII y los primeros 128 caracteres de UTF-8 coinciden, pero las letras acentuadas pasan a dos bytes. En ASCII los caracteres imprimibles son los códigos 32 a 126; el 127 (DEL) es de control.`,
  },
]
