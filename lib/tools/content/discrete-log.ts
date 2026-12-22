import type { ToolSection } from "../registry.ts"

export const discreteLogContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Busca $x$ tal que $g^x\\equiv r\\pmod p$, con $p$ primo de hasta diez cifras. Se puede elegir entre cuatro métodos y comparar cuántas operaciones hace cada uno. Si $r$ no es una potencia de $g$, lo dice.

Elevar módulo $p$ es rápido y deshacerlo no: en esa asimetría se apoyan Diffie-Hellman y ElGamal.`,
  },
  {
    title: "Cómo funciona",
    body: `Sea $n$ el orden de $g$.

- **Fuerza bruta:** se prueban $g^0,g^1,g^2\\dots$ Son hasta $n$ operaciones.
- **Paso enano-paso gigante:** con $m=\\lceil\\sqrt n\\,\\rceil$ se escribe $x=im+j$. Se guarda la tabla de los $g^j$ y se recorren $r\\,(g^{-m})^i$ hasta encontrar uno que esté en ella. Son $O(\\sqrt n)$ operaciones, pero también $O(\\sqrt n)$ de memoria.
- **ρ de Pollard:** un paseo aleatorio por elementos $g^ar^b$. Cuando se repite uno, $g^ar^b=g^Ar^B$ y $(b-B)\\,x\\equiv A-a\\pmod n$. Cuesta lo mismo que el anterior y no necesita memoria.
- **Pohlig-Hellman:** si $n=\\prod q_i^{e_i}$, se calcula $x$ módulo cada $q_i^{e_i}$ y se juntan las soluciones con el teorema chino del resto. El coste depende del **mayor primo** que divide a $n$.

Por el último método se eligen primos seguros, $p=2q+1$ con $q$ primo.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $5^x\\equiv37\\pmod{97}$, el orden de 5 es 96 y $m=10$.

**Paso enano:** $5^0,\\dots,5^9$ son 1, 5, 25, 28, 43, 21, 8, 40, 6 y 30.

**Paso gigante:** $5^{-10}\\equiv11$. Empezando en 37 y multiplicando por 11 salen 37, 19, 15, 68, 69, 80, 7, 77, 71 y **5**. El 5 está en la tabla, con $j=1$, y ha aparecido con $i=9$: $x=9\\cdot10+1=91$.

**Pohlig-Hellman:** $96=2^5\\cdot3$. Se obtiene $x\\equiv27\\pmod{32}$ y $x\\equiv1\\pmod3$, y el único número entre 0 y 95 que cumple las dos cosas es 91.`,
  },
]
