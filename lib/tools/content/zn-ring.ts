import type { ToolSection } from "../registry.ts"

export const znRingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Estudia el anillo $\\mathbb{Z}/n\\mathbb{Z}$ de los enteros módulo $n$ desde el punto de vista de la **teoría de anillos**. Para cada $n$ lista las **unidades**, los **divisores de cero**, los elementos **nilpotentes** e **idempotentes**, dice si es un **cuerpo** o un **dominio** y da su **característica**. Calcula todos los **ideales** (uno por divisor de $n$) y dibuja su retículo. Si le das un elemento $a$, lo clasifica y calcula su **inverso con Euclides extendido**, paso a paso. También dibuja las **tablas de Cayley** de la suma y el producto y comprueba el **isomorfismo del teorema chino** $\\mathbb{Z}/mk\\mathbb{Z}\\cong\\mathbb{Z}/m\\mathbb{Z}\\times\\mathbb{Z}/k\\mathbb{Z}$.`,
  },
  {
    title: "Cómo funciona",
    body: `**Unidades y divisores de cero.** $a$ es unidad si y solo si $\\gcd(a,n)=1$; si $g=\\gcd(a,n)>1$ y $a\\neq0$, entonces $a\\cdot\\frac{n}{g}\\equiv0$ y $a$ es divisor de cero. Hay $\\varphi(n)$ unidades y $n-\\varphi(n)-1$ divisores de cero.

**Nilpotentes e idempotentes.** $a$ es nilpotente si todo primo que divide a $n$ divide a $a$ (hay $n/\\operatorname{rad}(n)$). Es idempotente si $a^2\\equiv a$ (hay $2^{\\omega(n)}$, con $\\omega(n)$ el número de primos distintos).

**Ideales.** Todo ideal de $\\mathbb{Z}/n\\mathbb{Z}$ es principal, $(d)=d\\mathbb{Z}/n\\mathbb{Z}$ con $d\\mid n$, y $(d)\\subseteq(e)$ si y solo si $e\\mid d$. El cociente es $(\\mathbb{Z}/n\\mathbb{Z})/(d)\\cong\\mathbb{Z}/d\\mathbb{Z}$, así que $(d)$ es maximal (y primo) si y solo si $d$ es primo.

**Teorema chino.** La aplicación $x\\mapsto(x\\bmod m,\\,x\\bmod k)$ es un homomorfismo de anillos con núcleo $\\operatorname{mcm}(m,k)\\mathbb{Z}/mk\\mathbb{Z}$: es un isomorfismo si y solo si $\\gcd(m,k)=1$. Su inversa es $(r,s)\\mapsto r\\,e_1+s\\,e_2$, con los idempotentes $e_1\\equiv(1,0)$ y $e_2\\equiv(0,1)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $\\mathbb{Z}/12\\mathbb{Z}$, con $12=2^2\\cdot3$:

- **Unidades:** $\\{1,5,7,11\\}$, son $\\varphi(12)=4$.
- **Divisores de cero:** $\\{2,3,4,6,8,9,10\\}$, o sea $12-4-1=7$.
- **Nilpotentes:** $\\{0,6\\}$, porque $6^2=36\\equiv0$ y $12/\\operatorname{rad}(12)=12/6=2$.
- **Idempotentes:** $\\{0,1,4,9\\}$, que son $2^2=4$ (por ejemplo $9^2=81\\equiv9$).
- **Ideales:** uno por cada divisor $1,2,3,4,6,12$. El ideal $(4)=\\{0,4,8\\}$ tiene cociente $\\mathbb{Z}/4\\mathbb{Z}$, y $(2)$ y $(3)$ son los maximales.

El inverso de $5$ sale de $12=2\\cdot5+2$, $5=2\\cdot2+1$: $1=5-2\\cdot2=5-2(12-2\\cdot5)=5\\cdot5-2\\cdot12$, luego $5^{-1}=5$ ($5\\cdot5=25\\equiv1$). En cambio $8$ no tiene inverso: $\\gcd(8,12)=4$ y $8\\cdot3=24\\equiv0$.

Con $m=3$ y $k=4$: $e_1=4$ ($4\\equiv1\\bmod3$, $4\\equiv0\\bmod4$) y $e_2=9$, y $\\mathbb{Z}/12\\mathbb{Z}\\cong\\mathbb{Z}/3\\mathbb{Z}\\times\\mathbb{Z}/4\\mathbb{Z}$. Con $m=4$ y $k=6$ no hay isomorfismo: $\\gcd=2$ y $12\\mapsto(0,0)$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En los ejercicios de **Álgebra** sobre anillos y cuerpos finitos: comprobar si $\\mathbb{Z}/n\\mathbb{Z}$ es cuerpo o dominio, listar sus unidades o ideales y aplicar el teorema chino de los restos. Para resolver un **sistema de congruencias** usa la herramienta del teorema chino del resto, y para el mcd, el inverso o la potencia modular con números grandes, la de mcd extendido.`,
  },
]
