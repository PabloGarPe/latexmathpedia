import type { ToolSection } from "../registry.ts"

export const parametricIntegralContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Para una integral con parámetro
$$F(t)=\\int_{a(t)}^{b(t)}f(x,t)\\,dx$$
calcula $F(t)$, la derivada $F'(t)$ con la regla de Leibniz (cada término por separado) y la misma derivada por diferencias, para comprobar. También busca si hay una función sumable que domine a $\\partial f/\\partial t$ en el intervalo de $t$ que elijas, que es la hipótesis del teorema, y dibuja $F$ con su tangente. Los límites pueden depender de $t$ o ser \`inf\`.`,
  },
  {
    title: "Cómo funciona",
    body: `Si $|\\partial f/\\partial t(x,t)|\\le\\varphi(x)$ para todo $t$ del intervalo, con $\\varphi$ sumable, se puede derivar bajo el signo integral. Con límites variables se añaden los términos de los extremos:
$$F'(t)=\\int_{a(t)}^{b(t)}\\frac{\\partial f}{\\partial t}(x,t)\\,dx+f(b(t),t)\\,b'(t)-f(a(t),t)\\,a'(t).$$

La derivada parcial se obtiene de forma simbólica. La menor $\\varphi$ posible es $\\sup_t|\\partial f/\\partial t|$: la herramienta la estima en 25 valores de $t$ y calcula su integral. Basta con que sea finita en un intervalo pequeño alrededor del $t$ que interesa, porque la derivada es una propiedad local.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $F(t)=\\displaystyle\\int_0^{\\pi/2}\\frac{\\log(1+t\\operatorname{sen}^2x)}{\\operatorname{sen}^2x}\\,dx$ para $t\\ge 0$. La derivada parcial es $\\dfrac{1}{1+t\\operatorname{sen}^2x}\\le 1$, que está dominada por la constante 1 en $[0,\\tfrac\\pi2]$. Entonces
$$F'(t)=\\int_0^{\\pi/2}\\frac{dx}{1+t\\operatorname{sen}^2x}=\\frac{\\pi}{2\\sqrt{1+t}},$$
y como $F(0)=0$, queda $F(t)=\\pi\\left(\\sqrt{1+t}-1\\right)$. En $t=1$: $F(1)\\approx 1{,}301290$ y $F'(1)\\approx 1{,}110721$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Análisis III**, para los ejercicios de integrales dependientes de un parámetro, y como truco para calcular integrales sin primitiva elemental. Un caso que enseña mucho es $\\int_0^\\infty\\frac{1-e^{-tx^2}}{x^2}dx=\\sqrt{\\pi t}$: desde $t=0$ no hay función dominante, pero en $[t_0,\\infty)$ con $t_0>0$ domina $e^{-t_0x^2}$, y eso basta para derivar en todo $t>0$.`,
  },
]
