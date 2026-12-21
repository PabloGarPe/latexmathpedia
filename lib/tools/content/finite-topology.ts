import type { ToolSection } from "../registry.ts"

export const finiteTopologyContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Recibe un conjunto finito $X$ y una **familia de subconjuntos**, y comprueba si es una **topología**, una **base** o una **subbase**. Si falla, enseña el contraejemplo: la unión o la intersección que falta. Después da la topología que genera la familia, con sus **abiertos**, sus **cerrados** y su **base mínima**, dice qué **axiomas de separación** cumple y si el espacio es **conexo**, con sus componentes.`,
  },
  {
    title: "Cómo funciona",
    body: `Una familia $\\tau$ de subconjuntos de $X$ es una topología si cumple:

- **T1:** $\\emptyset, X\\in\\tau$;
- **T2:** la unión de elementos de $\\tau$ está en $\\tau$;
- **T3:** la intersección de una cantidad finita de elementos de $\\tau$ está en $\\tau$.

Si $X$ es finito solo hay una cantidad finita de abiertos, y basta comprobar T2 y T3 **de dos en dos**.

Una familia $\\mathcal{B}$ es **base** de alguna topología si cubre $X$ (B1) y, para cada $x\\in B_1\\cap B_2$, hay un $B\\in\\mathcal{B}$ con $x\\in B\\subseteq B_1\\cap B_2$ (B2). Para ser **subbase** basta con cubrir $X$ (S1): las intersecciones finitas de sus elementos ya forman una base.

En un espacio finito cada punto tiene un **menor abierto** $U(x)$, la intersección de todos los abiertos que lo contienen. Los $U(x)$ forman la base mínima y lo deciden casi todo. Por ejemplo, $x$ e $y$ se separan con abiertos disjuntos si y solo si $U(x)\\cap U(y)=\\emptyset$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $X=\\{a,b,c,d,e\\}$ y $\\mathcal{F}=\\{\\emptyset, X, \\{a\\}, \\{c,d\\}, \\{a,c,d\\}, \\{c,d,e\\}\\}$. Contiene a $\\emptyset$ y a $X$, y es cerrada por intersecciones, pero
$$\\{a\\}\\cup\\{c,d,e\\}=\\{a,c,d,e\\}\\notin\\mathcal{F},$$
así que falla T2 y **no es una topología**. La que genera se obtiene añadiendo ese conjunto, y tiene $7$ abiertos.

No es $T_0$, y basta mirar $c$ y $d$: están siempre en los mismos abiertos. Es conexa, porque el único abierto que contiene a $b$ es $X$, y por eso no hay dos abiertos propios disjuntos que cubran el espacio.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Topología**, para corregir los ejercicios de «¿es una topología?» y para tener a mano contraejemplos pequeños. Un espacio finito que es $T_1$ es siempre discreto, así que los ejemplos finitos interesantes son $T_0$ o ni eso: el más conocido es el de **Sierpinski**, $\\{a,b\\}$ con abiertos $\\emptyset$, $\\{a\\}$ y $\\{a,b\\}$, que es $T_0$ y conexo pero no $T_1$. Hay $1$, $4$, $29$ y $355$ topologías sobre conjuntos de $1$, $2$, $3$ y $4$ puntos.`,
  },
]
