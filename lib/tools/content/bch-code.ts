import type { ToolSection } from "../registry.ts"

export const bchCodeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Construye el código BCH en sentido estricto de longitud $n$ y distancia de diseño $\\delta$ sobre $\\mathbb{F}_q$; con $n=q-1$ es un **Reed-Solomon**. Codifica una información, le suma errores y la descodifica enseñando los cuatro pasos: **síndromes**, **ecuación clave** (algoritmo de Euclides), búsqueda de **Chien** y fórmula de **Forney**.

Los Reed-Solomon son los códigos de los discos compactos y de los QR.`,
  },
  {
    title: "Cómo funciona",
    body: `**Construcción.** Con $\\xi$ raíz $n$-ésima primitiva de la unidad, $g$ es el mínimo común múltiplo de los polinomios irreducibles de $\\xi,\\xi^2,\\dots,\\xi^{\\delta-1}$. Entonces $d\\ge\\delta$ y se corrigen $t=\\lfloor(\\delta-1)/2\\rfloor$ errores.

**Síndromes.** $s_j=y(\\xi^j)$ para $j=1,\\dots,\\delta-1$, y $S(X)=s_1+s_2X+\\dots+s_{\\delta-1}X^{\\delta-2}$. Si son todos 0, no hay error.

**Ecuación clave.** Si los errores son $e_i$ en las posiciones $k_i$, se definen el localizador $\\sigma(X)=\\prod(1-\\xi^{k_i}X)$ y el evaluador $\\omega$, que cumplen

$$S(X)\\,\\sigma(X)\\equiv\\omega(X)\\pmod{X^{\\delta-1}}.$$

Se resuelve con el algoritmo de Euclides para $X^{\\delta-1}$ y $S(X)$, parando en el primer resto de grado menor que $t$.

**Chien.** Se prueban todas las potencias: si $\\sigma(\\xi^i)=0$, hay un error en la posición $n-i$.

**Forney.** El valor del error en la posición $k$ es $-\\omega(\\xi^{-k})/\\sigma'(\\xi^{-k})$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**BCH binario** con $n=15$ y $\\delta=7$, sobre $\\mathbb{F}_{16}$ con $\\xi^4=\\xi+1$. El generador es $g=1+X+X^2+X^4+X^5+X^8+X^{10}$: un $[15,5]_2$ que corrige 3 errores.

Se envía $c=g$ y fallan las posiciones 5, 8 y 10: llega $y=1+X+X^2+X^4$.

- **Síndromes:** $\\xi^2,\\ \\xi+1,\\ \\xi^3+\\xi,\\ \\xi^2+1,\\ \\xi^2+\\xi,\\ \\xi^3$.
- **Ecuación clave:** tras tres divisiones, $\\sigma=1+\\xi^2X+\\xi^2X^2+(\\xi^2+1)X^3$ y $\\omega=\\xi^2+(\\xi^2+1)X^2$.
- **Chien:** $\\sigma(\\xi^i)=0$ para $i=5,7,10$, así que los errores están en $15-i$: 10, 8 y 5.
- **Forney:** los tres valen 1, como tiene que ser en binario.

**Reed-Solomon** sobre $\\mathbb{F}_8$ con $\\delta=5$: es un $[7,3,5]_8$. Con solo 4 símbolos de redundancia corrige 2 errores cualesquiera.`,
  },
]
