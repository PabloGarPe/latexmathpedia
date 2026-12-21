import type { ToolSection } from "../registry.ts"

export const lpSpacesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula la norma $\\|f\\|_p$ de una función en un intervalo, finito o infinito, para varios valores de $p$, incluido $p=\\infty$, y dice en qué espacios $L_p$ está. Con una segunda función $g$ comprueba las desigualdades de **Hölder** y **Minkowski**, y avisa cuando se da la igualdad. También explica si los espacios $L_p$ de ese intervalo están encajados.`,
  },
  {
    title: "Cómo funciona",
    body: `$$\\|f\\|_p=\\left(\\int|f|^p\\right)^{1/p}\\ (1\\le p<\\infty),\\qquad \\|f\\|_\\infty=\\inf\\{C:|f|\\le C\\ \\text{en casi todo punto}\\}.$$

- **Hölder**: $\\|fg\\|_1\\le\\|f\\|_p\\,\\|g\\|_{p^*}$, con $\\frac1p+\\frac1{p^*}=1$.
- **Minkowski**: $\\|f+g\\|_p\\le\\|f\\|_p+\\|g\\|_p$.
- **Inclusiones**: si el conjunto tiene medida finita $\\mu$ y $p<q$, entonces $L_q\\subset L_p$ y $\\|f\\|_p\\le\\|f\\|_q\\,\\mu^{\\frac1p-\\frac1q}$. Con medida infinita no hay inclusiones.

Las integrales se calculan numéricamente y se detecta si divergen. Cuando la convergencia es tan lenta que no se puede decidir, se dice. El supremo esencial se estima con el mayor valor encontrado, así que un punto suelto muy estrecho puede escaparse.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $f(x)=\\tfrac1{\\sqrt x}$ en $(0,1)$. Como
$$\\int_0^1 x^{-p/2}\\,dx=\\frac{1}{1-\\frac p2}\\quad\\text{si }p<2$$
y es infinita si $p\\ge 2$, $f\\in L_p$ justo para $p<2$. Con $p=\\tfrac32$: $\\|f\\|_{3/2}=4^{2/3}\\approx 2{,}519842$.

Tomamos $g(x)=x$ y $p^*=3$, con $\\|g\\|_3=4^{-1/3}\\approx 0{,}629961$. Hölder dice
$$\\|fg\\|_1=\\int_0^1\\sqrt x\\,dx=\\tfrac23\\ \\le\\ 4^{2/3}\\cdot 4^{-1/3}=4^{1/3}\\approx 1{,}587401.$$

En $(1,\\infty)$ ocurre lo contrario: $\\tfrac1x$ está en $L_2$ pero no en $L_1$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Análisis III**, para ver qué singularidades y qué colas admite cada $L_p$: cerca de un punto, $x^{-a}\\in L_p$ si $ap<1$; en el infinito, si $ap>1$. Un $p$ grande castiga los picos y un $p$ pequeño castiga las colas. Recuerda que en $L_p$ se identifican las funciones iguales en casi todo punto: sin eso, $\\|f\\|_p=0$ no implicaría $f=0$ y no sería una norma.`,
  },
]
