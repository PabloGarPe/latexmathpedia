import type { ToolSection } from "../registry.ts"

export const varianceTestContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Contrasta si la **varianza** de una población normal es $\\sigma_0^2$, a partir de la cuasivarianza o la cuasidesviación típica de una muestra. Obtienes el estadístico $\\chi^2$, el p-valor, los valores críticos, la región de rechazo y la decisión.`,
  },
  {
    title: "Fórmulas",
    body: `Con $H_0:\\sigma^2=\\sigma_0^2$ y datos normales,

$$\\chi^2=\\frac{(n-1)s^2}{\\sigma_0^2}\\sim\\chi^2_{n-1}$$

Según $H_1$ se rechaza por la derecha ($\\sigma^2>\\sigma_0^2$), por la izquierda ($\\sigma^2<\\sigma_0^2$) o por las dos colas, con $\\alpha/2$ en cada una. Como la $\\chi^2$ no es simétrica, el p-valor bilateral es el doble de la cola menor.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Una máquina debe llenar envases con varianza $\\sigma_0^2=20$. En $n=20$ envases se mide $s^2=30$. ¿Ha aumentado la variabilidad, con $\\alpha=0{,}05$?

$$\\chi^2=\\frac{19\\cdot 30}{20}=28{,}5$$

El valor crítico es $\\chi^2_{19;\\,0{,}95}=30{,}1435$ y el p-valor $0{,}074267$: **no se rechaza** $H_0$. Los datos no bastan para afirmar que ha aumentado.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para controlar la precisión de un proceso de medida o de fabricación. Exige que los datos sean aproximadamente **normales**: es un contraste mucho más sensible a ese supuesto que los de la media.`,
  },
]
