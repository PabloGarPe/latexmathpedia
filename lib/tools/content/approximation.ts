import type { ToolSection } from "../registry.ts"

export const approximationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Compara una probabilidad binomial exacta con sus dos aproximaciones clásicas: la **normal** (con y sin corrección por continuidad) y la de **Poisson**. Ves el valor de cada una, su error absoluto y relativo, si se cumplen las condiciones para usarla y la curva normal sobre las barras.`,
  },
  {
    title: "Fórmulas",
    body: `Si $X\\sim B(n,p)$ con $np\\ge 5$ y $n(1-p)\\ge 5$, entonces $X\\approx N\\left(np,\\sqrt{np(1-p)}\\right)$. Como se pasa de una variable discreta a una continua, cada entero $k$ ocupa el tramo $[k-0{,}5,\\;k+0{,}5]$:

$$P(a\\le X\\le b)\\approx\\Phi\\!\\left(\\frac{b+0{,}5-\\mu}{\\sigma}\\right)-\\Phi\\!\\left(\\frac{a-0{,}5-\\mu}{\\sigma}\\right)$$

Si $n\\ge 30$ y $p\\le 0{,}1$, $X\\approx P(\\lambda=np)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$X\\sim B(40;\\,0{,}3)$, así que $\\mu=12$ y $\\sigma=\\sqrt{8{,}4}=2{,}89828$. ¿$P(X\\le 10)$?

- Exacta: $0{,}308743$.
- Normal con corrección, $\\Phi\\!\\left(\\frac{10{,}5-12}{\\sigma}\\right)$: $0{,}302386$.
- Normal sin corrección: $0{,}245076$.
- Poisson con $\\lambda=12$: $0{,}347229$ (aquí no se cumple $p\\le 0{,}1$).

La corrección por continuidad reduce el error de 6 centésimas a menos de 1.`,
  },
  {
    title: "Cuándo usarla",
    body: `En los exámenes, cuando $n$ es grande y sumar términos de la binomial a mano no es viable. La normal va mejor cuanto más cerca esté $p$ de 0,5; la Poisson, cuando el éxito es raro. Si tienes la herramienta delante, usa el valor exacto.`,
  },
]
