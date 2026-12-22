import type { ToolSection } from "../registry.ts"

export const rsaContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `A partir de dos primos $p$ y $q$ y un exponente $e$, da la clave pública $(N,e)$ y la privada $d$. Cifra o descifra un número y enseña el descifrado con el **teorema chino del resto**, que es el que usan los programas.

La tercera opción lista los **mensajes fijos**, que se cifran en sí mismos, y las **claves privadas parejas**, otros exponentes que descifran igual que $d$.`,
  },
  {
    title: "Cómo funciona",
    body: `**Claves.** $N=pq$, $\\varphi(N)=(p-1)(q-1)$, un $e$ primo con $\\varphi(N)$ y $d=e^{-1}\\bmod\\varphi(N)$.

**Cifrar y descifrar.** $C=M^e\\bmod N$ y $M=C^d\\bmod N$. Funciona porque $ed\\equiv1$ módulo $p-1$ y módulo $q-1$, y entonces $M^{ed}\\equiv M$ módulo $p$ y módulo $q$.

**Con el teorema chino.** Se calculan $M_p=C^{\\,d\\bmod(p-1)}\\bmod p$ y $M_q=C^{\\,d\\bmod(q-1)}\\bmod q$, y

$$M=M_p\\,q\\,(q^{-1}\\bmod p)+M_q\\,p\\,(p^{-1}\\bmod q)\\bmod N.$$

Son dos potencias con números de la mitad de cifras: unas cuatro veces más rápido.

**Mensajes fijos.** Hay $(1+\\operatorname{mcd}(e-1,p-1))(1+\\operatorname{mcd}(e-1,q-1))$, como mínimo 9.

**Claves parejas.** Si $\\gamma=\\operatorname{mcm}(p-1,q-1)$ y $d_\\gamma=e^{-1}\\bmod\\gamma$, descifran todos los exponentes $d_\\gamma+k\\gamma$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $p=5$, $q=11$ y $e=3$: $N=55$, $\\varphi(N)=40$ y $d=27$, porque $3\\cdot27=81\\equiv1\\pmod{40}$.

**Cifrar** $M=4$: $4^3=64\\equiv9$.

**Descifrar** $C=12$:

- Módulo 5: $12\\equiv2$ y $27\\bmod4=3$, así que $M_5=2^3\\equiv3$.
- Módulo 11: $12\\equiv1$, así que $M_{11}=1$.
- $11^{-1}\\equiv1\\pmod5$ y $5^{-1}\\equiv9\\pmod{11}$: $M=3\\cdot11\\cdot1+1\\cdot5\\cdot9=78\\equiv23$.

**Mensajes fijos:** $(1+2)(1+2)=9$, que son 0, 1, 10, 11, 21, 34, 44, 45 y 54. Cifrar el 34 da 34.

**Claves parejas:** $\\gamma=20$ y $d_\\gamma=7$. Los exponentes 7, 27 y 47 descifran igual.`,
  },
]
