import type { ToolSection } from "../registry.ts"

export const chiSquareContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La **distribución $\\chi^2$ (ji cuadrado)** con $\\nu$ grados de libertad es la de una suma de $\\nu$ normales estándar al cuadrado. Es asimétrica, solo toma valores positivos y es la base de los intervalos de confianza de la **varianza**, de los contrastes de bondad de ajuste y de independencia, y de los contrastes de la varianza.

Esta calculadora te da, sin tablas, las probabilidades $P(X\\le x)$, $P(X\\ge x)$ y $P(a\\le X\\le b)$, y el valor $x$ que deja una probabilidad $p$ a su izquierda (el cuantil, $\\chi^2_{\\nu;\\,p}$), con la curva dibujada y los pasos.`,
  },
  {
    title: "Fórmulas",
    body: `Con $\\nu$ grados de libertad, la densidad es

$$f(x)=\\frac{x^{\\nu/2-1}\\,e^{-x/2}}{2^{\\nu/2}\\,\\Gamma(\\nu/2)},\\qquad x>0$$

La media es $\\nu$ y la varianza $2\\nu$. La función de distribución se calcula con la gamma incompleta regularizada, $F(x)=P\\!\\left(\\tfrac{\\nu}{2},\\tfrac{x}{2}\\right)$, y la cola derecha con su complementaria, $P(X\\ge x)=1-F(x)$, evaluada sin restar para no perder cifras en las colas.

Si $X_1,\\dots,X_n$ son normales $N(\\mu,\\sigma)$, entonces $\\dfrac{(n-1)\\,s^2}{\\sigma^2}\\sim\\chi^2_{n-1}$: de ahí sale el intervalo de la varianza.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $X\\sim\\chi^2_{10}$. El valor que deja a su derecha un $5\\,\\%$ es $\\chi^2_{10;\\,0{,}95}=18{,}307$, así que

$$P(X\\ge 18{,}307)=0{,}05\\qquad\\text{y}\\qquad P(X\\le 18{,}307)=0{,}95$$

Con 4 grados de libertad, $P(2\\le X\\le 6)=F(6)-F(2)=0{,}8009-0{,}2642=0{,}5366$. Y en la cola, con 10 grados, $P(X\\ge 100)\\approx 5{,}4\\cdot 10^{-17}$: una tabla ni siquiera llega ahí.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para el **valor crítico** de un contraste $\\chi^2$ (bondad de ajuste, independencia, varianza) busca el cuantil $1-\\alpha$; para el **p-valor** de un estadístico $\\chi^2$ ya calculado, usa $P(X\\ge x)$. Si trabajas con una muestra normal y quieres acotar la varianza de la población, usa directamente la [calculadora del intervalo de confianza de la varianza](/herramientas/intervalo-confianza-varianza). Para medias con la desviación típica estimada, la distribución que toca es la [t de Student](/herramientas/distribucion-t-student).`,
  },
]
