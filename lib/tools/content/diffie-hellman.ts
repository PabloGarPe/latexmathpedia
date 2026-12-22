import type { ToolSection } from "../registry.ts"

export const diffieHellmanContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Hace los cálculos de tres situaciones, con números de hasta 300 cifras:

- **Diffie-Hellman:** Alicia y Bernardo acuerdan una clave hablando por un canal que cualquiera puede escuchar. Una tabla dice qué valores conoce cada uno.
- **Intermediario:** Eva no solo escucha, también cambia los mensajes, y acaba compartiendo una clave con cada uno sin que lo noten.
- **ElGamal:** el mismo truco convertido en un cifrado de clave pública.`,
  },
  {
    title: "Cómo funciona",
    body: `Se fijan un primo $p$ y una base $g$, que son públicos.

**Diffie-Hellman.** Alicia elige $a$ en secreto y envía $g^a$; Bernardo elige $b$ y envía $g^b$. Los dos calculan $g^{ab}=(g^b)^a=(g^a)^b$ módulo $p$. Quien escucha tendría que sacar $g^{ab}$ de $g^a$ y $g^b$, y no se conoce otra forma que resolver un logaritmo discreto.

**Intermediario.** Eva cambia $g^a$ por $g^{a'}$ y $g^b$ por $g^{b'}$. Alicia calcula $g^{ab'}$ y Bernardo, $g^{a'b}$, dos claves que Eva también puede calcular. Se evita **autenticando** los mensajes.

**ElGamal.** La clave pública de Bernardo es $h=g^b$. Para cifrar $M$ se elige un $a$ nuevo y se envía $(C_1,C_2)=(g^a,\\,M\\cdot h^a)$. Bernardo descifra con $M=C_2\\cdot(C_1^{\\,b})^{-1}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $p=23$, $g=5$, $a=6$ y $b=15$:

- Alicia envía $5^6\\equiv8$ y Bernardo, $5^{15}\\equiv19$.
- Alicia calcula $19^6\\equiv2$ y Bernardo, $8^{15}\\equiv2$. La clave es 2.

**Con Eva** usando $a'=3$ y $b'=4$: a Bernardo le llega $5^3\\equiv10$ y a Alicia, $5^4\\equiv4$. Alicia obtiene $4^6\\equiv2$ y Bernardo, $10^{15}\\equiv5$: dos claves distintas, y Eva tiene las dos.

**ElGamal** con los mismos números y $M=10$: $C_1=8$, la máscara es $19^6\\equiv2$ y $C_2=10\\cdot2=20$. Bernardo calcula $8^{15}\\equiv2$, cuyo inverso es 12, y $20\\cdot12=240\\equiv10$.`,
  },
]
