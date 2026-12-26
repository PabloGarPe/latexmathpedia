import type { ToolSection } from "../registry.ts"

export const integersContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Descompone en **factores primos** hasta ocho enteros positivos (de hasta $10^{15}$) y da, del primero, todos sus **divisores**, cuántos son $\\tau(n)$, su suma $\\sigma(n)$, el indicador de Euler $\\varphi(n)$ y el radical. Con dos o más números calcula además el **mcd** y el **mcm** comparando los exponentes de cada primo.`,
  },
  {
    title: "Cómo funciona",
    body: `Se divide entre $2$, entre $3$ y entre los candidatos $6k\\pm1$ mientras el cuadrado del candidato no pase del resto; lo que queda, si es mayor que $1$, es el último primo. Con $n=p_1^{e_1}\\cdots p_k^{e_k}$:

$$\\tau(n)=\\prod(e_i+1),\\qquad \\sigma(n)=\\prod\\frac{p_i^{e_i+1}-1}{p_i-1},\\qquad \\varphi(n)=\\prod p_i^{e_i-1}(p_i-1).$$

El mcd toma de cada primo el **menor** exponente y el mcm el **mayor**, y siempre se cumple $\\operatorname{mcd}(a,b)\\cdot\\operatorname{mcm}(a,b)=ab$. Los productos grandes se calculan con enteros de precisión arbitraria, así que no pierden cifras.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $360=2^3\\cdot3^2\\cdot5$: $\\tau=(3+1)(2+1)(1+1)=24$ divisores, $\\sigma=15\\cdot13\\cdot6=1170$ y $\\varphi=4\\cdot6\\cdot4=96$.

Con $360$, $84=2^2\\cdot3\\cdot7$ y $126=2\\cdot3^2\\cdot7$: el menor exponente de $2$ es $1$, el de $3$ es $1$ y el de $5$ y $7$ es $0$, así que $\\operatorname{mcd}=2\\cdot3=6$. Con los mayores, $\\operatorname{mcm}=2^3\\cdot3^2\\cdot5\\cdot7=2520$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para simplificar fracciones, hallar el mcm de denominadores, contar divisores, ver si un número es un cuadrado perfecto (todos sus exponentes son pares) o comprobar a mano ejercicios de congruencias, donde $\\varphi(n)$ aparece en el teorema de Euler. Si buscas factorizar números de más de 15 cifras, mira [factorización de enteros: Fermat y Pollard](/herramientas/factorizacion-de-enteros-fermat-pollard).`,
  },
]
