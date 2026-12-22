import type { ToolSection } from "../registry.ts"

export const factoringContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Busca un factor de un entero $N$ con cinco métodos y enseña la tabla de cada uno: **divisiones**, **Fermat**, **ρ de Pollard**, **$p-1$ de Pollard** y, si se conoce **$\\varphi(N)$**, la ecuación que da los dos primos.

Quien factoriza el módulo de una clave RSA puede calcular la clave privada; por eso importa saber qué primos son fáciles de encontrar.`,
  },
  {
    title: "Cómo funciona",
    body: `- **Divisiones:** hasta $\\sqrt N$.
- **Fermat:** se busca $a\\ge\\lceil\\sqrt N\\,\\rceil$ tal que $a^2-N=b^2$; entonces $N=(a+b)(a-b)$. Es rápido si los dos factores están cerca.
- **ρ de Pollard:** con $f(x)=x^2+1$ se calculan $a_{i+1}=f(a_i)$ y $b_{i+1}=f(f(b_i))$ hasta que $\\operatorname{mcd}(a_i-b_i,N)\\neq1$. Módulo un factor $p$, la sucesión se repite tras unos $\\sqrt p$ pasos.
- **$p-1$ de Pollard:** se calcula $a^{B!}$. Si $p-1$ divide a $B!$, entonces $a^{B!}\\equiv1\\pmod p$ y $\\operatorname{mcd}(a^{B!}-1,N)$ da $p$.
- **Con $\\varphi(N)$:** $p+q=N+1-\\varphi(N)$ y $pq=N$, así que son las raíces de $X^2-(N+1-\\varphi(N))X+N$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**Fermat** con $N=200819$: $\\lceil\\sqrt N\\,\\rceil=449$.

- $449^2-N=782$, que no es un cuadrado.
- $450^2-N=1681=41^2$. Entonces $N=(450+41)(450-41)=491\\cdot409$.

**ρ de Pollard** con $N=10147$ y $a_1=5$, $b_1=26$: las parejas siguientes son $(26,1715)$, $(677,2699)$, $(1715,8348)$, $(8743,7701)$ y $(2699,8466)$. En la última el mcd es 73, y $10147=73\\cdot139$.

**$p-1$** con $N=65537196611$ y base 2: el mcd de $2^{8!}-1$ con $N$ es 65537, porque $65536=2^{16}$ solo tiene doses. El otro factor es $1000003$.

**Con $\\varphi(55)=40$:** $p+q=16$ y $X^2-16X+55=0$ da 5 y 11.`,
  },
]
