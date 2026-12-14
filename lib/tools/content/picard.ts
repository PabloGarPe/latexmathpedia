import type { ToolSection } from "../registry.ts"

export const picardContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Construye los **iterantes de Picard** del problema $y'=f(x,y)$, $y(x_0)=y_0$ y los dibuja sobre la solución. En el rectángulo $R=[x_0-a,x_0+a]\\times[y_0-b,y_0+b]$ estima $M=\\max|f|$ y la constante de Lipschitz $L$, y da el **intervalo de existencia y unicidad** del teorema de Picard-Lipschitz local y la cota del error de cada iterante. Si $f$ es un polinomio en $x$ e $y$, escribe además los iterantes exactos, como se hacen a mano.`,
  },
  {
    title: "Fórmulas",
    body: `$$\\varphi_0(x)=y_0,\\qquad \\varphi_{k+1}(x)=y_0+\\int_{x_0}^{x}f\\big(s,\\varphi_k(s)\\big)\\,ds$$

Si $f$ es continua en $R$ y lipschitziana respecto de $y$ con constante $L$, el problema tiene una única solución en $|x-x_0|\\le h$, con

$$h=\\min\\left(a,\\ \\frac bM\\right),$$

y los iterantes convergen a ella uniformemente:

$$|\\varphi_k(x)-\\varphi(x)|\\le \\frac{M L^k h^{k+1}}{(k+1)!}.$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$y'=x^2+y^2$, $y(0)=0$, con $a=b=1$. En $R$, $M=2$ y $|\\partial f/\\partial y|=|2y|\\le 2=L$, así que $h=\\min(1,\\tfrac12)=\\tfrac12$. Los iterantes son

$$\\varphi_1=\\frac{x^3}{3},\\quad \\varphi_2=\\frac{x^3}{3}+\\frac{x^7}{63},\\quad \\varphi_3=\\frac{x^3}{3}+\\frac{x^7}{63}+\\frac{2x^{11}}{2079}+\\frac{x^{15}}{59535}$$

y la cota del error de $\\varphi_3$ en $[-\\tfrac12,\\tfrac12]$ es $\\frac{2\\cdot 2^3\\cdot(1/2)^4}{4!}=\\frac1{24}$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar los iterantes de un ejercicio de los Temas 4 y 5 y ver qué significa el intervalo del teorema: fuera de $[x_0-h,x_0+h]$ los iterantes pueden separarse de la solución, o la solución puede dejar de existir. La cota del teorema suele ser muy pesimista, y la tabla la compara con el error real.`,
  },
]
