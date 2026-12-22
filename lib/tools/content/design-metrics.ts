import type { ToolSection } from "../registry.ts"

export const designMetricsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `A partir de los módulos (paquetes) de un sistema y de quién depende de quién, calcula el **acoplamiento aferente** $C_a$ y **eferente** $C_e$, la **inestabilidad**, la **abstracción** y la **distancia a la secuencia principal** de Martin, y detecta **ciclos de dependencias** y dependencias hacia módulos menos estables.`,
  },
  {
    title: "Fórmulas",
    body: `$C_a$ es cuántos módulos dependen del tuyo y $C_e$ de cuántos dependes tú. La **inestabilidad** es $I=\\dfrac{C_e}{C_a+C_e}$ ($0$: muy estable, difícil de cambiar; $1$: inestable). La **abstracción** es $A=\\dfrac{\\text{clases abstractas}}{\\text{clases}}$. La **secuencia principal** es $A+I=1$ y la distancia $D=|A+I-1|$. Un módulo estable y concreto está en la *zona de dolor*; uno inestable y abstracto, en la *zona de inutilidad*. Los principios asociados son el de **dependencias acíclicas** (sin ciclos), el de **dependencias estables** (depender de lo más estable que uno) y el de **inversión de dependencias** (depender de abstracciones).`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Si \`ui\` depende de \`core\` y \`util\`, y \`core\` de \`util\`: $I(\\text{ui})=2/2=1$, $I(\\text{core})=1/2$ e $I(\\text{util})=0/2=0$. Con $\\text{util}$ concreto ($A=0$) su distancia es $D=1$: está en la zona de dolor, porque todos dependen de él y no se puede extender sin modificarlo.`,
  },
]
