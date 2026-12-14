import type { ToolSection } from "../registry.ts"

export const crtContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve un **sistema de congruencias** $x\\equiv a_i\\pmod{m_i}$ con el **teorema chino del resto**, tanto si los módulos son **primos entre sí** como si **no lo son**. Da la solución $x\\equiv a\\pmod{m}$, enseña cada combinación de dos congruencias y, cuando los módulos son coprimos, también el método clásico con $M_i$ e $y_i$. Si el sistema es **incompatible**, dice qué par de congruencias chocan y por qué.`,
  },
  {
    title: "Cómo funciona",
    body: `**Módulos coprimos.** Con $M=m_1m_2\\cdots m_n$, $M_i=M/m_i$ e $y_i\\equiv M_i^{-1}\\pmod{m_i}$, la única solución módulo $M$ es

$$x\\equiv\\sum_i a_i\\,M_i\\,y_i\\pmod M.$$

**Módulos cualesquiera.** Se combinan las congruencias de dos en dos. Con $g=\\gcd(m_1,m_2)$, el sistema $x\\equiv a_1\\ (m_1)$, $x\\equiv a_2\\ (m_2)$ tiene solución si y solo si $g\\mid(a_2-a_1)$, y entonces $x=a_1+m_1t$ con $t\\equiv\\frac{a_2-a_1}{g}\\left(\\frac{m_1}{g}\\right)^{-1}\\pmod{m_2/g}$, que es única módulo $\\operatorname{mcm}(m_1,m_2)$. La nueva congruencia se combina con la siguiente, y así hasta el final.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$x\\equiv2\\ (3)$, $x\\equiv3\\ (5)$, $x\\equiv2\\ (7)$. Son coprimos, $M=105$ y $M_i=35,\\,21,\\,15$ con $y_i=2,\\,1,\\,1$ (porque $35\\cdot2\\equiv1\\ (3)$, $21\\equiv1\\ (5)$ y $15\\equiv1\\ (7)$). Entonces $x\\equiv2\\cdot35\\cdot2+3\\cdot21\\cdot1+2\\cdot15\\cdot1=233\\equiv23\\pmod{105}$.

Con módulos no coprimos: $x\\equiv2\\ (12)$ y $x\\equiv8\\ (18)$. Aquí $g=6$ y $8-2=6$ es múltiplo de $6$, así que hay solución: $x\\equiv26\\pmod{36}$. En cambio, $x\\equiv1\\ (4)$ y $x\\equiv2\\ (6)$ son incompatibles: $g=2$ no divide a $1$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En los ejercicios de congruencias de Álgebra y Matemática Discreta, y como ingrediente de la criptografía (RSA con el teorema chino para acelerar el descifrado) y de la aritmética con módulos pequeños. Para las operaciones sueltas (inverso, potencia, mcd) usa la herramienta de mcd extendido e inverso modular.`,
  },
]
