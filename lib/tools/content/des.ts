import type { ToolSection } from "../registry.ts"

export const desContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Cifra o descifra un bloque de 64 bits con **DES** y deja ver **las 16 rondas**: mitades, clave de ronda, expansión, XOR, S-cajas, permutación y resultado. Mide también el **efecto avalancha** cambiando un bit de la entrada. Con **3DES** enseña las tres pasadas, con dos o tres claves distintas.`,
  },
  {
    title: "Cómo funciona",
    body: `El DES es una **red de Feistel**. Tras una permutación inicial, el bloque se parte en $L_0$ y $R_0$ y se repite 16 veces

$$L_i=R_{i-1},\\qquad R_i=L_{i-1}\\oplus F(k_i,R_{i-1}).$$

La función $F$ expande $R$ de 32 a 48 bits, le suma la clave de ronda y pasa cada grupo de 6 bits por una **S-caja** que devuelve 4: los bits de los extremos eligen la fila y los cuatro del medio, la columna. Al final se permutan los 32 bits.

De la clave de 64 bits se usan 56. Se parte en dos mitades que en cada ronda giran una o dos posiciones, y de ellas se eligen 48 bits.

**Descifrar** es repetir el circuito con las claves al revés, sin que $F$ tenga que ser inversible. **3DES** calcula $E(k_3,D(k_2,E(k_1,M)))$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con la clave \`133457799BBCDFF1\` y el bloque \`0123456789ABCDEF\` se obtiene \`85E813540F0AB405\`.

Una S-caja, a mano: para $S_5(011011)$, los extremos son 0 y 1, así que la fila es $01=1$; en medio queda $1101=13$, que es la columna. En la fila 1 y columna 13 de $S_5$ hay un 9, luego sale 1001.

Cambia un bit de la entrada y mira la tabla de avalancha: en tres o cuatro rondas ya cambian unos 32 de los 64 bits, la mitad, y ahí se mantiene.

**Errata frecuente:** un cifrado de clave de 168 bits elige una entre $2^{168}$ permutaciones, no entre $2^{168}!$; las permutaciones de bloques de 64 bits son $2^{64}!$.`,
  },
]
