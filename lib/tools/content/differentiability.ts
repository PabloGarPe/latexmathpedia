import type { ToolSection } from "../registry.ts"

export const differentiabilityContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Para una función definida con **dos fórmulas** (una a la izquierda de $x_0$ y otra a la derecha) estudia la **continuidad** y la **derivabilidad** en $x_0$: límites laterales, derivadas laterales y la conclusión.`,
  },
  {
    title: "Criterio",
    body: `$f$ es derivable en $x_0$ si y solo si existen y coinciden las derivadas laterales $f'_-(x_0)=\\lim_{h\\to0^-}\\dfrac{f(x_0+h)-f(x_0)}h$ y $f'_+(x_0)=\\lim_{h\\to0^+}\\dfrac{f(x_0+h)-f(x_0)}h$. Derivable implica continua, pero no al revés: en un **punto anguloso** las derivadas laterales existen y son distintas, y en una **tangente vertical** el cociente tiende a $\\pm\\infty$.

Los límites se estiman con $h=10^{-1},\\dots,10^{-6}$, así que los resultados son numéricos; la tabla de cocientes incrementales permite ver por qué sale cada uno.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$f(x)=-x$ si $x<0$ y $f(x)=x$ si $x\\ge0$ es $|x|$: continua en $0$ con $f'_-(0)=-1$ y $f'_+(0)=1$, luego no es derivable. La función $f(x)=0$ si $x<0$ y $x^2$ si $x\\ge0$ sí lo es, con $f'(0)=0$.`,
  },
]
