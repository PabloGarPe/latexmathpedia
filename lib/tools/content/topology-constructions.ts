import type { ToolSection } from "../registry.ts"

export const topologyConstructionsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Construye un espacio topológico a partir de otros, siempre con conjuntos finitos: el **subespacio** $A\\subseteq X$, el **producto** $X\\times Y$, la **suma** o unión disjunta $X\\sqcup Y$, el **cociente** $X/R$ y las topologías **inicial** y **final** asociadas a una aplicación. Da los abiertos, una base y las componentes conexas del resultado. En el cociente enseña qué abiertos son **saturados** y calcula la saturación $R[W]$ del conjunto que elijas.`,
  },
  {
    title: "Cómo funciona",
    body: `- **Subespacio:** los abiertos de $A$ son los $U\\cap A$ con $U$ abierto de $X$.
- **Producto:** las cajas $U\\times V$, con $U$ y $V$ abiertos, forman una base. No todo abierto es una caja.
- **Suma:** $W$ es abierto si $W\\cap X$ y $W\\cap Y$ lo son en cada espacio.
- **Cociente:** un conjunto $V$ de clases es abierto si $p^{-1}(V)$ es abierto en $X$, donde $p:X\\to X/R$ es la proyección.
- **Inicial** (débil): la menos fina de $X$ que hace continua a $f$. Sus abiertos son los $f^{-1}(V)$.
- **Final** (fuerte): la más fina de $Y$ que hace continua a $f$. $V$ es abierto si $f^{-1}(V)$ lo es.

La **saturación** de $W$ es $R[W]=p^{-1}(p(W))$: la unión de todas las clases que tocan a $W$. Los abiertos del cociente se corresponden con los abiertos **saturados** de $X$, los que cumplen $R[U]=U$.

El subespacio y el producto son topologías iniciales (de la inclusión y de las proyecciones); la suma y el cociente son finales.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $X=\\{a,b,c,d,e\\}$ con $\\tau=\\{\\emptyset,\\{d\\},\\{a,b,c\\},\\{a,b,c,d\\},X\\}$ y la relación de clases $\\{a,b,c\\}$ y $\\{d,e\\}$.

La saturación de $\\{d\\}$ es $\\{d,e\\}$, así que $\\{d\\}$ no es saturado, y tampoco lo es $\\{a,b,c,d\\}$, cuya saturación es $X$. Quedan $\\emptyset$, $\\{a,b,c\\}$ y $X$, y el cociente tiene tres abiertos:
$$\\tau_{X/R}=\\bigl\\{\\emptyset,\\ \\{[a]\\},\\ X/R\\bigr\\}.$$
Es el espacio de Sierpinski. La proyección $p$ no es abierta: $\\{d\\}$ es abierto y su imagen $\\{[d]\\}$ no lo es.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Topología**, para comprobar a mano las construcciones del tema de topologías inducidas y para ver qué propiedades se conservan. El producto es conexo si lo son los factores, y el cociente de un conexo es conexo, pero una suma nunca lo es. Los axiomas de separación pasan a los subespacios (hasta $T_3$) y no, en general, a los cocientes. Con infinitos factores la topología producto y la de cajas son distintas; con una cantidad finita, como aquí, coinciden.`,
  },
]
