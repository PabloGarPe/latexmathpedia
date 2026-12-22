import type { ToolSection } from "../registry.ts"

export const numberFieldContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Trabaja en el anillo cociente $\\mathbb{Q}[x]/(f)$: dice si es un **cuerpo** (si $f$ es irreducible), y para un elemento $\\alpha=g(x)$ da su **inverso** por Bézout, su **polinomio mínimo** y **característico**, su **traza** y su **norma**, además del producto $\\alpha\\beta$ módulo $f$.`,
  },
  {
    title: "Teoría",
    body: `Los restos módulo $f$ de grado menor que $n=\\deg f$ forman una base $1,x,\\dots,x^{n-1}$. Multiplicar por $\\alpha$ es una aplicación lineal de matriz $M_\\alpha$: su polinomio característico $\\chi_\\alpha$ anula a $\\alpha$ (Cayley-Hamilton), su determinante es la **norma** y su traza, la **traza**. El polinomio mínimo es el de menor grado que anula a $\\alpha$ y divide al característico. $\\alpha$ es invertible si y solo si $\\gcd(\\alpha,f)=1$; si $f$ es irreducible todo elemento no nulo lo es. Por el primer teorema de isomorfía, $\\mathbb{Q}[x]/(m_\\alpha)\\cong\\mathbb{Q}(\\alpha)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $\\mathbb{Q}[x]/(x^2-2)$ con $\\alpha=1+x$ (es $1+\\sqrt2$): traza $2$, norma $1-2=-1$, mínimo $y^2-2y-1$ e inverso $-1+x$, porque $(1+\\sqrt2)(\\sqrt2-1)=1$. En $\\mathbb{Q}[x]/(x^2-1)$, $x-1$ no es invertible: $(x-1)(x+1)=0$.`,
  },
]
