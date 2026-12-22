import type { ToolSection } from "../registry.ts"

export const meanValueContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Comprueba las hipótesis del **teorema de Rolle**, del **valor medio de Lagrange** y del **valor medio de Cauchy** y busca los puntos $c$ que dan la tesis. También calcula la derivada de la **función inversa**.`,
  },
  {
    title: "Teoremas",
    body: `Si $f$ es continua en $[a,b]$ y derivable en $(a,b)$, existe $c\\in(a,b)$ con $f'(c)=\\dfrac{f(b)-f(a)}{b-a}$ (Lagrange); si además $f(a)=f(b)$ es $f'(c)=0$ (Rolle). Con $f,g$ continuas en $[a,b]$ y derivables en $(a,b)$, existe $c$ con $(f(b)-f(a))\\,g'(c)=(g(b)-g(a))\\,f'(c)$ (Cauchy). Si $f'(x_0)\\ne0$, $f$ es invertible cerca de $x_0$ y $(f^{-1})'(f(x_0))=\\dfrac1{f'(x_0)}$.

Las derivadas se calculan simbólicamente y las hipótesis se miran en una malla, así que «se cumple» significa «no se ha visto fallar». El teorema garantiza **algún** $c$, no uno solo: la herramienta los busca todos.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$f(x)=x^3-x$ en $[-1,1]$ cumple $f(-1)=f(1)=0$, así que Rolle da $f'(c)=3c^2-1=0$, es decir $c=\\pm\\dfrac1{\\sqrt3}\\approx\\pm0{,}5774$. Para $f(x)=|x|$ en el mismo intervalo falla la derivabilidad en $0$ y el teorema no se puede aplicar.`,
  },
]
