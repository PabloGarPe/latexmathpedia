import type { ToolSection } from "../registry.ts"

export const lipschitzContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Estudia si $f(t,y)$ es **lipschitziana respecto de su segundo argumento** en $[t_0,t_0+T]\\times\\mathbb R$, estima la constante y dibuja soluciones que parten de datos iniciales casi iguales. Es una estimación numérica: orienta, no demuestra.`,
  },
  {
    title: "Fórmulas",
    body: `$f$ es lipschitziana respecto de $y$ si existe $L>0$ con

$$|f(t,y_1)-f(t,y_2)|\\le L\\,|y_1-y_2|$$

Si es derivable respecto de $y$, equivale a $\\left|\\dfrac{\\partial f}{\\partial y}\\right|\\le L$.

**Cauchy-Lipschitz**: si $f$ es continua y lipschitziana en $[t_0,t_0+T]\\times\\mathbb R$, para cada $\\eta$ el problema de valor inicial tiene una única solución en todo el intervalo. Si solo lo es localmente, existe y es única en un intervalo que puede ser más pequeño. Las hipótesis son suficientes, no necesarias.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $t\\in[0,1]$:

- [$f=t+\\sin y$](/herramientas/condicion-de-lipschitz?f=t%2Bsin%28y%29&b=1): lipschitziana con $L=1$, porque $|\\cos y|\\le1$.
- [$f=y^2$](/herramientas/condicion-de-lipschitz?f=y%5E2&b=1&y0=1): solo localmente, con $L=2R$ en $[-R,R]$. Con $\\eta=1$ la solución $1/(1-t)$ explota en $t=1$.
- [$f=\\sqrt{|y|}$](/herramientas/condicion-de-lipschitz?f=sqrt%28abs%28y%29%29): no lo es en ningún entorno de $y=0$, y con $\\eta=0$ tanto $y=0$ como $y=t^2/4$ son soluciones.
- [$f=t^2+y^2$](/herramientas/condicion-de-lipschitz?f=t%5E2%2By%5E2&b=1): no cumple la hipótesis del teorema; sí en cada banda $|y|\\le R$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de existencia y unicidad. Para construir la solución por aproximaciones sucesivas, usa [iterantes de Picard](/herramientas/iterantes-de-picard).`,
  },
]
