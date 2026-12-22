import type { ToolSection } from "../registry.ts"

export const finiteFieldContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Construye $\\mathbb{F}_{p^n}=(\\mathbb{Z}/p\\mathbb{Z})[x]/(f)$ a partir de un primo $p$ y un polinomio $f$ de grado $n$. Dice si $f$ es **irreducible** (si no lo es, lo factoriza) y si además es **primitivo**, da el **orden de $x$**, hace sumas, productos, inversos y cocientes, y escribe la **tabla de potencias** de $x$. El otro modo lista todos los polinomios irreducibles y primitivos de un grado.

Es la aritmética que usan el AES (en $\\mathbb{F}_{256}$), los registros de desplazamiento y los códigos BCH y Reed-Solomon.`,
  },
  {
    title: "Cómo funciona",
    body: `**Irreducible.** $f$ de grado $n$ es irreducible si y solo si $x^{p^n}\\equiv x\\pmod f$ y, para cada primo $q\\mid n$, $\\operatorname{mcd}(x^{p^{n/q}}-x,\\,f)=1$.

**Orden de $x$.** Los $p^n-1$ elementos no nulos forman un grupo cíclico, así que el orden de $x$ divide a $p^n-1$. El polinomio es **primitivo** si ese orden es $p^n-1$: basta comprobar que $x^{(p^n-1)/q}\\neq1$ para cada primo $q$ que divide a $p^n-1$.

**Cuántos hay.** El grupo tiene $\\varphi(p^n-1)$ generadores y cada polinomio primitivo reúne $n$ de ellos, de modo que hay $\\varphi(p^n-1)/n$ polinomios primitivos mónicos de grado $n$.

**Logaritmos.** Si $f$ es primitivo, todo elemento no nulo es $x^i$, y multiplicar es sumar exponentes: $x^i\\cdot x^j=x^{(i+j)\\bmod(p^n-1)}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $p=2$ y $f=x^3+x+1$ se obtiene $\\mathbb{F}_8$. En él $x^3=x+1$, así que

$$(x+1)(x^2+1)=x^3+x^2+x+1=(x+1)+x^2+x+1=x^2.$$

El inverso de $x+1$ es $x^2+x$, porque $(x+1)(x^2+x)=x^3+x=1$. Como $7$ es primo, cualquier elemento distinto de $0$ y $1$ tiene orden $7$: los dos irreducibles de grado 3 son primitivos.

En grado 4 ya no pasa. $x^4+x^3+1$ es primitivo (orden 15), pero $x^4+x^3+x^2+x+1$ es irreducible y **no** primitivo: divide a $x^5-1$ y $x$ tiene orden 5. El polinomio del AES, $x^8+x^4+x^3+x+1$, tampoco lo es: $x$ tiene orden 51.`,
  },
]
