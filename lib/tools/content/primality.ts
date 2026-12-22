import type { ToolSection } from "../registry.ts"

export const primalityContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Decide si un número de hasta 300 cifras es primo y enseña cómo:

- **Miller-Rabin** y **Fermat**, con las bases que se quieran, avisando cuando dan un falso positivo.
- **Divisiones** por todos los impares hasta $\\sqrt N$.

También cuenta los primos hasta $x$ para compararlos con $x/\\ln x$, y **busca primos** de un número de bits dado, enseñando los candidatos que se descartan.`,
  },
  {
    title: "Cómo funciona",
    body: `**Fermat.** Si $p$ es primo y $p\\nmid a$, entonces $a^{p-1}\\equiv1\\pmod p$. Si $a^{N-1}\\not\\equiv1$, $N$ es compuesto con seguridad. Si sale 1 no se sabe: los números de **Carmichael** lo cumplen con todas las bases primas con ellos.

**Miller-Rabin.** Se escribe $N-1=2^s\\,t$ con $t$ impar y se calculan $a^t,a^{2t},\\dots,a^{2^{s-1}t}$. Si $N$ es primo, la primera es 1 o alguna es $-1$, porque módulo un primo las únicas raíces cuadradas de 1 son $\\pm1$. Un compuesto pasa como mucho con una de cada cuatro bases: con $w$ bases al azar, la probabilidad de error no llega a $1/4^w$.

**Cuántos primos hay.** $\\pi(x)\\sim x/\\ln x$: cerca de $x$, uno de cada $\\ln x$ números es primo. Por eso para encontrar un primo grande basta probar impares al azar.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**$N=104729$.** $N-1=2^3\\cdot13091$.

- Con $a=23654$: $a^t\\equiv17018$, $a^{2t}\\equiv36639$ y $a^{4t}\\equiv-1$. Pasa.
- Con $a=785$: $a^t\\equiv1$. Pasa.
- Con $a=56149$: $a^t\\equiv36639$ y $a^{2t}\\equiv-1$. Pasa.

Con tres bases al azar, la probabilidad de equivocarse es menor que $1/4^3\\approx0{,}016$. Y, en efecto, es primo.

**$N=91=7\\cdot13$.** Con $a=3$, $3^{90}\\equiv1$: engaña al test de Fermat. Miller-Rabin lo descubre, porque $90=2\\cdot45$ y $3^{45}\\equiv27$, que no es ni 1 ni $-1$.

**$N=561=3\\cdot11\\cdot17$.** Es de Carmichael: las 320 bases primas con él pasan el test de Fermat, y solo 10 pasan el de Miller-Rabin.`,
  },
]
