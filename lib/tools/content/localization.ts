import type { ToolSection } from "../registry.ts"

export const localizationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula el **anillo de fracciones** $AS^{-1}$ de $A=\\mathbb{Z}$ o $A=\\mathbb{Z}/n\\mathbb{Z}$ respecto de un sistema multiplicativo $S$, dado por unos generadores (todos sus productos, con el $1$) o como el complemento $A\\setminus(p)$ de un ideal primo. En $\\mathbb{Z}$ dice qué denominadores se permiten ($\\mathbb{Z}[1/N]$, $\\mathbb{Z}_{(p)}$), qué primos siguen siéndolo y si una fracción $a/b$ está en el anillo. En $\\mathbb{Z}/n\\mathbb{Z}$ da el anillo resultante, el **núcleo** de $A\\to AS^{-1}$, qué primos de $n$ sobreviven y si dos fracciones $a/s$ y $a'/s'$ son iguales, con el $t\\in S$ que lo prueba.`,
  },
  {
    title: "Cómo funciona",
    body: `**La relación.** En $AS^{-1}$, $\\dfrac as=\\dfrac{a'}{s'}$ si y solo si existe $t\\in S$ con $t(as'-a's)=0$. El $t$ hace falta cuando $A$ tiene divisores de cero. El homomorfismo $f:A\\to AS^{-1}$, $a\\mapsto a/1$, tiene núcleo $\\{a:\\exists s\\in S,\\ sa=0\\}$.

**En $\\mathbb{Z}$.** $\\mathbb{Z}S^{-1}=\\{a/b\\}$ con los primos de $b$ entre los que dividen a algún elemento de $S$: con $S=\\langle s_1,\\dots,s_k\\rangle$ es $\\mathbb{Z}[1/N]$, $N=\\operatorname{rad}(s_1\\cdots s_k)$. Los ideales primos de $AS^{-1}$ son los $PS^{-1}$ con $P$ primo y $P\\cap S=\\emptyset$: los $(p)$ con $p$ que no divide a ningún $s_i$, más $(0)$. Con $S=\\mathbb{Z}\\setminus(p)$ sale $\\mathbb{Z}_{(p)}$, que solo tiene los primos $(0)$ y $(p)$.

**En $\\mathbb{Z}/n\\mathbb{Z}$.** Por el teorema chino $\\mathbb{Z}/n\\mathbb{Z}\\cong\\prod\\mathbb{Z}/p^e\\mathbb{Z}$. Un primo $p\\mid n$ **sobrevive** si no divide a ningún elemento de $S$; si divide a alguno, ese elemento es nilpotente en la componente $p$ y al invertirlo esa componente se anula. Así $AS^{-1}\\cong\\prod_{p\\text{ sobrevive}}\\mathbb{Z}/p^e\\mathbb{Z}=\\mathbb{Z}/d\\mathbb{Z}$ y $\\ker f=(d)$. Si $0\\in S$, $AS^{-1}=0$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$A=\\mathbb{Z}/12\\mathbb{Z}$ con $S=\\{1,2,4,8\\}$ (los productos de $2$ módulo $12$). Como $12=2^2\\cdot3$ y solo $2$ divide a un elemento de $S$, sobrevive el $3$: $AS^{-1}\\cong\\mathbb{Z}/3\\mathbb{Z}$, con $d=3$ y $\\ker f=(3)=\\{0,3,6,9\\}$. Comprobación: $4\\cdot3=12\\equiv0$, así que $3/1=0/1$.

Las fracciones $1/2$ y $7/2$ son iguales: $1\\cdot2-7\\cdot2=-12\\equiv0$ (basta $t=1$). En cambio $1/1\\neq0/1$ porque ningún $t\\in S$ cumple $t\\cdot1\\equiv0$.

En $\\mathbb{Z}$ con $S=\\langle2,3\\rangle$: $\\mathbb{Z}S^{-1}=\\mathbb{Z}[1/6]$, y $5/12$ está dentro mientras $1/10$ no (hay un $5$ en el denominador). Los primos que siguen siéndolo son $(0)$ y los $(p)$ con $p\\ge5$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En Álgebra 1, con los anillos de fracciones y su propiedad universal: para ver con casos concretos cuándo $A\\to AS^{-1}$ es inyectivo (solo si $S$ no tiene divisores de cero), cómo se localiza un anillo con divisores de cero y qué ideales primos sobreviven. Con $S=A\\setminus\\{0\\}$ en un dominio sale el cuerpo de fracciones, como $\\mathbb{Q}=Q(\\mathbb{Z})$.`,
  },
]
