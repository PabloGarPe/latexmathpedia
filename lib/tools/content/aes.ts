import type { ToolSection } from "../registry.ts"

export const aesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Cifra o descifra un bloque de 16 bytes con **AES-128, 192 o 256** y permite recorrer **cada transformación**: el estado como matriz de $4\\times4$ bytes, lo que ha cambiado y la clave de la ronda. Incluye la **expansión de la clave** palabra a palabra, el cálculo de la **S-caja** de cualquier byte y el efecto avalancha.`,
  },
  {
    title: "Cómo funciona",
    body: `El bloque se coloca **por columnas** en una matriz de $4\\times4$ y se le suma la primera clave. Cada ronda aplica:

1. **SubBytes:** cada byte se cambia por el de la S-caja, que es su inverso en $\\mathbb{F}_{256}$ seguido de una aplicación afín.
2. **ShiftRows:** la fila $r$ gira $r$ posiciones a la izquierda.
3. **MixColumns:** cada columna se multiplica por la matriz circulante de $(2,3,1,1)$, con las operaciones de $\\mathbb{F}_{256}=\\mathbb{F}_2[x]/(x^8+x^4+x^3+x+1)$. En la última ronda no se hace.
4. **AddRoundKey:** se suma la clave de la ronda.

Son 10, 12 o 14 rondas según la clave mida 16, 24 o 32 bytes. Para descifrar se aplican las inversas en orden contrario.

**Clave.** Cada palabra es la de $n_k$ puestos atrás más la anterior; en las que son múltiplo de $n_k$, la anterior se gira, pasa por la S-caja y se le suma una constante.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Es el ejemplo de la norma FIPS 197: clave \`2b7e1516 28aed2a6 abf71588 09cf4f3c\` y bloque \`3243f6a8 885a308d 313198a2 e0370734\`. El cifrado es \`3925841d 02dc09fb dc118597 196a0b32\`.

**La S-caja del byte 53.** En binario es 01010011, el polinomio $x^6+x^4+x+1$. Su inverso es $x^7+x^6+x^3+x$, es decir, \`ca\`, y la aplicación afín lo lleva a \`ed\`. El 0, que no tiene inverso, se deja en 0 y pasa a \`63\`.

**Avalancha.** Al cambiar un bit de la entrada, tras la primera ronda solo ha cambiado una columna, y tras la segunda ya cambian los 16 bytes.`,
  },
]
