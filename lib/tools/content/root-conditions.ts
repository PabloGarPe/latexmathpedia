import type { ToolSection } from "../registry.ts"

export const rootConditionsContent: ToolSection[] = [
  {
    title: "Qué comprueba",
    body: `Antes de lanzar un método iterativo conviene saber si **está garantizado que converge**. Esta herramienta comprueba, una a una, las hipótesis de los teoremas de convergencia global de **Newton**, de **regula falsi** y del **punto fijo** en un intervalo $[a,b]$, y muestra qué hipótesis falla y dónde. También compara el **índice de eficiencia** de los métodos.`,
  },
  {
    title: "Los teoremas",
    body: `**Newton (teorema 3.9).** Si $f\\in C^2[a,b]$, $f(a)f(b)<0$, $f'$ no se anula y $f''$ no cambia de signo, hay un único cero $x^*$ en $[a,b]$ y Newton converge a él desde cualquier $x_1$ con $f(x_1)f''(x_1)>0$.

**Regula falsi (teoremas 3.2 y 3.8).** Con las condiciones de Fourier, $f(a)<0<f(b)$ y $f$ convexa, hay un único cero y el método converge monótonamente, con convergencia lineal (un extremo queda fijo).

**Punto fijo.** Si $\\varphi([a,b])\\subseteq[a,b]$ y $L=\\max|\\varphi'|<1$, hay un único punto fijo y $x_{n+1}=\\varphi(x_n)$ converge desde cualquier $x_0$, con la cota a priori $|x_n-x^*|\\le \\dfrac{L^n}{1-L}|x_1-x_0|$.`,
  },
  {
    title: "Índice de eficiencia",
    body: `Un método de orden $p$ que gasta $m$ evaluaciones de función por iteración tiene índice $p^{1/m}$. Punto fijo, bisección y regula falsi valen 1; Newton, $\\sqrt2\\approx1{,}414$ (evalúa $f$ y $f'$); la secante, $\\frac{1+\\sqrt5}{2}\\approx1{,}618$ con una sola evaluación: con el mismo trabajo, la secante llega más cerca que Newton.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $f(x)=x^2-2$ en $[1,2]$: $f(1)=-1<0<f(2)=2$, $f'=2x>0$ y $f''=2>0$, así que se cumple el teorema 3.9. Solo sirve como $x_1$ el extremo $b=2$ (allí $f\\,f''>0$) y los $x>\\sqrt2$. Para $\\varphi(x)=\\cos x$ en $[0,1]$, $\\varphi([0,1])=[\\cos1,1]\\subseteq[0,1]$ y $L=\\sin1\\approx0{,}84<1$: converge a $0{,}7391$ desde cualquier $x_0$.`,
  },
]
