import type { ToolSection } from "../registry.ts"

export const partialFractionsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Descompone una fracción racional $\\dfrac{P(x)}{Q(x)}$ en **fracciones simples** y calcula su **integral**. Divide primero si el grado de $P$ no es menor que el de $Q$, factoriza el denominador con raíces racionales (con sus multiplicidades) y admite, además, **un factor cuadrático irreducible**. Los coeficientes salen exactos, como fracciones, no como decimales.`,
  },
  {
    title: "Cómo funciona",
    body: `Para cada raíz $r$ de multiplicidad $m$ del denominador se plantean los términos

$$\\frac{A_1}{x-r}+\\frac{A_2}{(x-r)^2}+\\dots+\\frac{A_m}{(x-r)^m},$$

y para un factor cuadrático $q(x)=ax^2+bx+c$ sin raíces reales, un término $\\dfrac{Bx+C}{q(x)}$. Se multiplica toda la igualdad por $Q(x)$ y se igualan los coeficientes de cada potencia de $x$: queda un sistema lineal con tantas incógnitas como el grado de $Q$, que se resuelve con fracciones exactas.

Las primitivas son inmediatas: $\\int\\frac{A}{x-r}dx=A\\ln|x-r|$, $\\int\\frac{A}{(x-r)^k}dx=-\\frac{A}{(k-1)(x-r)^{k-1}}$ y, para el cuadrático, un logaritmo (de la parte que es la derivada de $q$) más un arco tangente.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $\\dfrac{x^2+3x+5}{x^3-x}$ el denominador es $x(x-1)(x+1)$, así que

$$\\frac{x^2+3x+5}{x(x-1)(x+1)}=\\frac{A}{x}+\\frac{B}{x-1}+\\frac{C}{x+1}.$$

Multiplicando por $x(x-1)(x+1)$ y dando a $x$ los valores $0$, $1$ y $-1$ salen $A=-5$, $B=\\tfrac92$ y $C=\\tfrac32$. La integral es $-5\\ln|x|+\\tfrac92\\ln|x-1|+\\tfrac32\\ln|x+1|+C$.

Con un factor cuadrático, $\\dfrac{1}{x(x^2+1)}=\\dfrac1x-\\dfrac{x}{x^2+1}$, y su integral es $\\ln|x|-\\tfrac12\\ln(x^2+1)+C$.`,
  },
  {
    title: "Límites",
    body: `- Si el denominador tiene un factor irreducible de grado 3 o más, o dos factores cuadráticos distintos, la herramienta lo dice y no descompone: haría falta factorizar sobre los reales o los complejos.
- Un cuadrático repetido como $(x^2+1)^2$ tampoco se admite: pide términos extra con $(Bx+C)/q^2$.
- El grado del denominador se limita a 10.
- Escribe el denominador **desarrollado**: $x^3-x$, no $x(x-1)(x+1)$ con paréntesis.`,
  },
]
