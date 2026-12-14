import type { ToolSection } from "../registry.ts"

export const modularContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Cuatro operaciones de **aritmética modular** con enteros de hasta 300 cifras, siempre exactas y con la tabla de pasos:

- el **máximo común divisor extendido**: $\\gcd(a,b)$, los coeficientes de Bézout $x,y$ con $ax+by=\\gcd(a,b)$ y el mínimo común múltiplo;
- el **inverso modular** $a^{-1}\\bmod m$;
- la **potencia modular** $a^e\\bmod m$ por exponenciación rápida;
- la **congruencia lineal** $ax\\equiv b\\pmod m$, con todas sus soluciones.`,
  },
  {
    title: "Cómo funciona",
    body: `El **algoritmo de Euclides extendido** divide repetidamente, $r_{i}=r_{i-2}-q_i\\,r_{i-1}$, y arrastra a la vez los coeficientes $s_i=s_{i-2}-q_is_{i-1}$ y $t_i=t_{i-2}-q_it_{i-1}$ partiendo de $(a,1,0)$ y $(b,0,1)$, de modo que en cada fila $r_i=a\\,s_i+b\\,t_i$. El último resto no nulo es el $\\gcd$.

- **Inverso**: existe si y solo si $\\gcd(a,m)=1$, y entonces $a\\,x+m\\,y=1$ da $a\\,x\\equiv1\\pmod m$.
- **Potencia**: se escribe $e$ en binario y se multiplican las potencias $a^{2^i}\\bmod m$ de los bits que valen 1, con unas $\\log_2 e$ multiplicaciones.
- **Congruencia lineal**: con $g=\\gcd(a,m)$ hay solución si y solo si $g\\mid b$, y entonces hay $g$ soluciones módulo $m$, separadas $m/g$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**mcd(1071, 462).** $1071=2\\cdot462+147$, $462=3\\cdot147+21$, $147=7\\cdot21$, luego $\\gcd=21$ y $21=1071\\cdot(-3)+462\\cdot7$.

**Inverso de 17 módulo 3120** (el cálculo de la clave privada en un RSA de juguete): $\\gcd(17,3120)=1$ y $17\\cdot2753=46801=15\\cdot3120+1$, así que $17^{-1}\\equiv2753$.

**$6x\\equiv9\\pmod{15}$.** $g=3$ divide a $9$: se divide todo entre $3$, $2x\\equiv3\\pmod5$, que da $x\\equiv4\\pmod5$. Las tres soluciones módulo $15$ son $4,\\,9,\\,14$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de congruencias, criptografía básica (RSA, Diffie-Hellman) y teoría de números de Álgebra y Matemática Discreta. Si tienes un sistema de varias congruencias, usa la herramienta del teorema chino del resto, que reutiliza estos mismos cálculos.`,
  },
]
