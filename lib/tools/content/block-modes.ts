import type { ToolSection } from "../registry.ts"

export const blockModesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Cifra un mensaje de varios bloques con **AES** en los modos **ECB**, **CBC**, **CTR** y **OFB**. De cada bloque enseña el texto en claro (con su relleno), lo que entra en el cifrado y lo que sale. Cifra también un **dibujo**, para ver por qué ECB no se debe usar, y calcula qué pasa al descifrar si se **estropea un bit** por el camino.`,
  },
  {
    title: "Cómo funciona",
    body: `Un cifrado en bloque solo sabe cifrar bloques de tamaño fijo. El **modo** dice cómo encadenarlos:

- **ECB:** $C_i=E(k,M_i)$. Bloques iguales dan cifrados iguales.
- **CBC:** $C_i=E(k,M_i\\oplus C_{i-1})$, con $C_0=IV$. Se cifra en serie y se descifra en paralelo.
- **CTR:** $C_i=M_i\\oplus E(k,IV+i)$. Es un cifrado en flujo que se hace en paralelo.
- **OFB:** $O_i=E(k,O_{i-1})$ y $C_i=M_i\\oplus O_i$, con $O_0=IV$.

**Relleno.** ECB y CBC necesitan bloques completos: si faltan $s$ bytes se añaden $s$ bytes de valor $s$; si no falta ninguno, un bloque entero de 16.

**Errores.** Con un bit estropeado en $C_i$: en ECB se pierde el bloque $i$; en CBC se pierde el $i$ y cambia ese bit en el $i+1$; en CTR y OFB solo cambia ese bit.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El mensaje «Transferir 100 €. Transferir 100 €. Adiós.» ocupa 47 bytes, porque cada € son tres y la ó, dos. Falta uno para completar 48: en CBC se añade un byte \`01\`.

Con 48 bytes justos se añadiría un bloque entero de bytes \`10\` (16 en hexadecimal). Si no, al descifrar un mensaje que acabase por casualidad en \`01\` no se sabría si ese byte es relleno.

Pon el modo ECB y mira el dibujo: cada casilla es un bloque, las iguales se cifran igual y la cara se reconoce. En CBC, CTR y OFB solo queda ruido.`,
  },
]
