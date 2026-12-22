import type { ToolSection } from "../registry.ts"

export const classicalCipherContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Cifra y descifra textos con seis métodos históricos: **César**, **afín**, **Vigenère**, **Hill**, la **escítala** espartana y el **tablero de Polibio**. Se puede usar el alfabeto castellano de 27 letras, con la Ñ, o el internacional de 26. En los de sustitución enseña la cuenta de cada letra y en Hill, el determinante y la matriz inversa.`,
  },
  {
    title: "Cómo funciona",
    body: `Las letras se numeran desde $A=0$ y se trabaja en $\\mathbb{Z}/N\\mathbb{Z}$, con $N=27$ o $26$.

- **César:** $E(k,M)=M+k$. **Afín:** $E(k,M)=aM+b$, con $\\operatorname{mcd}(a,N)=1$ para poder despejar $M=a^{-1}(C-b)$.
- **Vigenère:** la clave se repite bajo el mensaje y cada letra se suma a la suya: $C_i=M_i+k_{i\\bmod r}$.
- **Hill:** el mensaje se corta en bloques de $n$ letras que se ponen en columna, y $C=k\\cdot M$ con una matriz $k$ inversible. Para descifrar, $k^{-1}=|k|^{-1}\\operatorname{adj}(k)$, y hace falta que $|k|$ sea primo con $N$.
- **Escítala:** se escribe en $k$ filas y se lee por columnas. No cambia las letras, solo su orden: es una **transposición**.
- **Polibio:** cada letra se cambia por su fila y su columna en un tablero de $5\\times5$, con I y J en la misma casilla.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**Vigenère**, clave CIFRA y mensaje «HOLA AMIGOS», con 27 letras. La H es 7 y la C es 2: $7+2=9$, que es la J. La O es 15 y la I es 8: $15+8=23$, la W. Siguiendo así sale \`JWPRAÑPLGS\`.

**Hill**, clave PELIGROSO, que por filas es

$$k=\\begin{pmatrix}16&4&11\\\\8&6&18\\\\15&19&15\\end{pmatrix}.$$

«AMIGOCONDUCTORZ» se corta en AMI, GOC, OND, UCT y ORZ, y da \`BAXPMABJEXAFEUM\`.

**Escítala** con $k=3$: «CIFRA CON LA ESCITALA» se escribe en las filas CIFRAC, ONLAES y CITALA y por columnas se lee \`COCINIFLTRAAAELCSA\`.`,
  },
]
