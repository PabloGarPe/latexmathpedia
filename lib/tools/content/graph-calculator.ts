import type { ToolSection } from "../registry.ts"

export const graphCalculatorContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dibuja hasta cuatro funciones de $x$ en una ventana que fijas tú y marca sus **puntos notables**: raíces, máximos y mínimos locales, cortes entre funciones y la ordenada en el origen. También puede superponer la **derivada** de cada una.`,
  },
  {
    title: "Cómo se encuentran",
    body: `Se evalúa la función en una malla de 1200 puntos y cada **cambio de signo** se afina por bisección. Una raíz es un cambio de signo de $f$; un extremo, uno de $f'$ (que sale exacta con números duales): máximo si la curvatura es negativa y mínimo si es positiva; una intersección, uno de $f-g$. Los polos (como en $\\tan x$ o $1/x$) cambian de signo sin anularse y se descartan comprobando que $|f|$ sea pequeña en la raíz. Un contacto sin cruce, como $x^2$ en $0$, no cambia de signo y puede pasar inadvertido.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $f(x)=x^3-3x$ la derivada es $3x^2-3$, que se anula en $x=\\pm1$: en $x=-1$ hay un máximo de valor $2$ y en $x=1$ un mínimo de valor $-2$. Las raíces son $0$ y $\\pm\\sqrt3\\approx\\pm1{,}732$. Con $g(x)=\\sin x$ se ven además los puntos donde ambas curvas se cruzan.`,
  },
]
