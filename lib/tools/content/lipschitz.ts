import type { ToolSection } from "../registry.ts"

export const lipschitzContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Estudia si $f(x,y)$ es **lipschitziana respecto de $y$** en la franja $[a,b]\\times\\mathbb R$, estima la constante y dibuja soluciones que parten de datos iniciales casi iguales. Es una estimación numérica: orienta, no demuestra.`,
  },
  {
    title: "Fórmulas",
    body: `$f$ es lipschitziana respecto de $y$ si existe $L$ con

$$|f(x,y_1)-f(x,y_2)|\\le L\\,|y_1-y_2|$$

**Cauchy-Lipschitz**: si $f$ es continua y globalmente lipschitziana en la franja, el problema de valor inicial tiene una única solución en todo $[a,b]$. Si solo lo es localmente, la solución es única pero puede no llegar hasta $b$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `- [$y'=\\sqrt{|y|}$, $y(0)=0$](/herramientas/condicion-de-lipschitz?f=sqrt%28abs%28y%29%29&y0=0): no es lipschitziana en $y=0$, y tanto $y=0$ como $y=x^2/4$ son soluciones.
- [$y'=y^2$, $y(0)=1$](/herramientas/condicion-de-lipschitz?f=y%5E2&y0=1): solo local; la solución $1/(1-x)$ explota en $x=1$.
- [$y'=\\sin y$](/herramientas/condicion-de-lipschitz?f=sin%28y%29&y0=1): global con $L=1$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de existencia y unicidad. Para construir la solución por aproximaciones sucesivas, usa [iterantes de Picard](/herramientas/iterantes-de-picard).`,
  },
]
