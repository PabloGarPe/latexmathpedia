import type { ToolSection } from "../registry.ts"

export const limitsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Estima el **límite de una función de una variable** cuando $x$ tiende a un número, a $+\\infty$ o a $-\\infty$. Mira los valores de $f$ por la izquierda y por la derecha (o hacia el infinito), decide si convergen, divergen u oscilan, y reconoce el resultado si es un número sencillo ($\\tfrac12$, $e$, $\\pi/2$…). Nombra la **indeterminación** de la operación más externa y, si es $\\tfrac00$ o $\\tfrac\\infty\\infty$, enseña los pasos de la **regla de L'Hôpital**.`,
  },
  {
    title: "Cómo funciona",
    body: `Un límite es lo que hace $f(x)$ cuando $x$ se acerca al punto, sin llegar a él. La herramienta evalúa $f$ en una sucesión de puntos cada vez más cercanos y analiza la sucesión de valores:

- si se **estabiliza**, el límite es ese valor;
- si **crece sin cota** y con el mismo signo, es $+\\infty$ o $-\\infty$;
- si los límites laterales son **distintos** u oscila, **no existe**.

Las indeterminaciones que reconoce son $\\tfrac00$, $\\tfrac\\infty\\infty$, $0\\cdot\\infty$, $\\infty-\\infty$, $1^\\infty$, $0^0$ e $\\infty^0$. Con $\\tfrac00$ o $\\tfrac\\infty\\infty$ aplica **L'Hôpital**: si $\\lim\\frac{f'}{g'}$ existe, entonces $\\lim\\frac fg=\\lim\\frac{f'}{g'}$, tantas veces como haga falta.`,
  },
  {
    title: "Ejemplos resueltos",
    body: `**Límite notable.** $\\displaystyle\\lim_{x\\to0}\\frac{\\sin x}{x}$ es $\\tfrac00$. Derivando, $\\frac{\\cos x}{1}\\to1$.

**Infinito entre infinito.** $\\displaystyle\\lim_{x\\to\\infty}\\frac{e^x}{x^2}$: $\\frac{e^x}{2x}$ sigue siendo $\\tfrac\\infty\\infty$, y $\\frac{e^x}{2}\\to+\\infty$. La exponencial gana a cualquier potencia.

**Un número $e$.** $\\displaystyle\\lim_{x\\to\\infty}\\left(1+\\frac1x\\right)^x=e$ es de la forma $1^\\infty$.

**Diferencia de infinitos.** $\\displaystyle\\lim_{x\\to\\infty}\\left(\\sqrt{x^2+x}-x\\right)=\\tfrac12$, que sale multiplicando y dividiendo por el conjugado.`,
  },
  {
    title: "Límites de la herramienta",
    body: `- Es un cálculo **numérico**: un resultado es un indicio muy fiable, no una demostración. Para entregarlo en un examen, razona el paso (L'Hôpital, conjugado, límites notables).
- Cuando los valores no se estabilizan con los datos disponibles, lo dice en lugar de inventar un resultado.
- Funciones con oscilaciones infinitas cerca del punto ($\\sin\\frac1x$) se detectan como «no existe».
- Solo hay una variable, $x$. Usa \`ln\`, \`exp\`, \`sqrt\`, \`sin\`, \`cos\`, \`tan\`, \`atan\`, \`abs\`… y \`pi\`, \`e\`.`,
  },
]
