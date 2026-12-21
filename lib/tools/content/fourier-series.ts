import type { ToolSection } from "../registry.ts"

export const fourierSeriesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dada una función definida a trozos en un periodo, calcula sus coeficientes de Fourier $a_n$ y $b_n$, con **fórmula exacta** si los trozos son polinomios, y dibuja la suma parcial $S_N$ junto a la función y a la media de Fejér $\\sigma_N$. Dice a qué converge la serie en el punto que elijas, mide el fenómeno de Gibbs y comprueba la identidad de Parseval. Otro modo dibuja los núcleos de Dirichlet y Fejér.

Cada trozo va en una línea, \`de 0 a pi: x\`, y el periodo va del primer extremo al último.`,
  },
  {
    title: "Cómo funciona",
    body: `Con periodo $2\\pi$,
$$f\\sim\\frac{a_0}2+\\sum_{n=1}^\\infty(a_n\\cos nx+b_n\\operatorname{sen}nx),$$
$$a_n=\\frac1\\pi\\int f\\cos nx,\\quad b_n=\\frac1\\pi\\int f\\operatorname{sen}nx.$$
Con otro periodo $T$ se cambia $nx$ por $2\\pi nx/T$ y $\\tfrac1\\pi$ por $\\tfrac2T$.

- **Convergencia puntual.** Si existen los límites laterales y se cumple la condición de Dini, $S_N(x)\\to\\dfrac{f(x^+)+f(x^-)}2$.
- **Gibbs.** Cerca de un salto, $S_N$ se pasa cerca de un 8,95 % del salto por muy grande que sea $N$.
- **Fejér.** Las medias $\\sigma_N=\\frac{S_0+\\cdots+S_N}{N+1}$ convergen uniformemente si $f$ es continua y periódica.
- **Parseval.** $\\displaystyle\\frac1\\pi\\int f^2=\\frac{a_0^2}2+\\sum_{n=1}^\\infty(a_n^2+b_n^2)$ si $f\\in L_2$.

Las fórmulas exactas salen de integrar por partes: solo cuentan los saltos de $f$ y de sus derivadas en los puntos de corte.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $f=0$ en $[0,\\pi)$ y $f=1$ en $[\\pi,2\\pi)$. Entonces $a_0=1$, $a_n=0$ para $n\\ge 1$ y
$$b_n=\\frac1\\pi\\int_\\pi^{2\\pi}\\operatorname{sen}nx\\,dx=\\frac{(-1)^n-1}{n\\pi}=\\begin{cases}-\\dfrac2{n\\pi}&n\\text{ impar}\\\\[1ex]0&n\\text{ par.}\\end{cases}$$
Por tanto $f\\sim\\dfrac12-\\dfrac2\\pi\\left(\\operatorname{sen}x+\\dfrac{\\operatorname{sen}3x}3+\\dfrac{\\operatorname{sen}5x}5+\\cdots\\right)$.

En $x=\\pi$ todos los senos se anulan y la serie vale $\\tfrac12$, la media de los límites laterales 0 y 1. Parseval da $1=\\dfrac12+\\dfrac4{\\pi^2}\\displaystyle\\sum_{n\\text{ impar}}\\frac1{n^2}$, de donde $\\displaystyle\\sum_{n\\text{ impar}}\\frac1{n^2}=\\frac{\\pi^2}8$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Análisis III** y en ecuaciones en derivadas parciales, para comprobar coeficientes y ver cómo converge la serie. Conviene mirar antes la simetría: si $f$ es par solo hay cosenos, y si es impar solo senos. Cuidado con los extremos del periodo: $f(x)=x$ en $[0,2\\pi)$ es continua ahí, pero su extensión periódica salta en 0, y por eso sus coeficientes decrecen solo como $1/n$. Cuantas más derivadas continuas tenga la extensión, más rápido decrecen.`,
  },
]
