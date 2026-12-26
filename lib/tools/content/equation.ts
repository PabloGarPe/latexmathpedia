import type { ToolSection } from "../registry.ts"

export const equationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve **ecuaciones polinómicas** con coeficientes enteros, decimales o fracciones, de grado 1 hasta 24. Da las **raíces racionales exactas** con su multiplicidad, resuelve la de segundo grado con la **fórmula** (con el discriminante y el radical simplificado) y calcula las demás raíces, reales o complejas, de forma aproximada. Acepta la ecuación con igualdad, como \`x^2 = 5x - 6\`.`,
  },
  {
    title: "Cómo funciona",
    body: `Por el **teorema de las raíces racionales**, si $p/q$ es una raíz del polinomio con coeficientes enteros, entonces $p$ divide al término independiente y $q$ al coeficiente director. Se prueban todos los candidatos, y cada raíz encontrada se divide fuera con la regla de Ruffini hasta agotar su multiplicidad.

Lo que queda se resuelve así:

- **Grado 2:** $x=\\dfrac{-b\\pm\\sqrt{\\Delta}}{2a}$ con $\\Delta=b^2-4ac$. Si $\\Delta>0$ hay dos raíces reales, si $\\Delta=0$ una doble y si $\\Delta<0$ dos complejas conjugadas. El radical se simplifica, de modo que $\\sqrt{72}$ sale como $6\\sqrt2$.
- **Grado mayor:** las raíces se calculan numéricamente, tras separar los factores repetidos para que ninguna se pierda.

Se cumple siempre que hay tantas raíces como el grado, contando multiplicidades, y que su suma es $-a_{n-1}/a_n$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $x^3-6x^2+11x-6=0$, los candidatos son los divisores de $6$: $\\pm1,\\pm2,\\pm3,\\pm6$. Se comprueba que $1$, $2$ y $3$ anulan el polinomio, así que

$$x^3-6x^2+11x-6=(x-1)(x-2)(x-3).$$

Para $x^2+2x+5=0$, $\\Delta=4-20=-16<0$, y las raíces son $x=\\dfrac{-2\\pm4i}{2}=-1\\pm2i$.

Para $x^3-1=0$ hay una raíz racional, $x=1$, y queda $x^2+x+1=0$ con $\\Delta=-3$: $x=\\dfrac{-1\\pm\\sqrt3\\,i}{2}$.`,
  },
  {
    title: "Límites y errores típicos",
    body: `- No hay fórmula con radicales para los polinomios de grado 5 o más en general (teorema de Abel-Ruffini): las raíces no racionales de esos grados son aproximadas.
- Si el término independiente o el coeficiente director tiene muchísimos divisores, la herramienta lo avisa y calcula todas las raíces numéricamente.
- Una raíz **doble** ($(x-2)^2=0$) se cuenta dos veces: aparece una vez con multiplicidad $2$.
- Al pasar todo a un miembro, $x^2=5x-6$ equivale a $x^2-5x+6=0$, y es eso lo que se resuelve.`,
  },
]
