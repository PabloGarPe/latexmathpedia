import type { ToolSection } from "../registry.ts"

export const anovaContent: ToolSection[] = [
  {
    title: "Qué contrasta",
    body: `El **ANOVA de un factor** contrasta si $k$ grupos (tratamientos) tienen la misma media: $H_0:\\mu_1=\\dots=\\mu_k$ frente a «alguna media es distinta», suponiendo datos normales con la misma varianza. La variabilidad total se descompone en la que hay **entre** grupos y la que hay **dentro** de ellos.`,
  },
  {
    title: "Fórmulas",
    body: `$$SST=\\underbrace{\\sum_i n_i(\\bar x_i-\\bar x)^2}_{SSB}+\\underbrace{\\sum_i(n_i-1)s_i^2}_{SSW},\\qquad F=\\frac{SSB/(k-1)}{SSW/(N-k)}\\sim F_{k-1,\\,N-k}\\ \\text{bajo }H_0$$

Se rechaza $H_0$ si $F>F_{k-1,N-k;\\,1-\\alpha}$. Si se rechaza, las **comparaciones de Bonferroni** dan un intervalo para cada diferencia $\\bar x_i-\\bar x_j$ con $\\bar x_i-\\bar x_j\\pm t_{N-k;\\,1-\\alpha/(2m)}\\sqrt{MSW(1/n_i+1/n_j)}$, siendo $m=\\binom k2$ el número de parejas; si el intervalo no contiene 0, esas medias difieren. Con dos grupos, $F=t^2$ de la $t$ de varianza combinada.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Tres grupos de 4 datos con medias 5, 7 y 9 y cuasivarianzas $2/3$: $SSB=4(4+0+4)=32$, $SSW=9\\cdot\\frac23=6$, así que $F=\\dfrac{32/2}{6/9}=24$ con 2 y 9 grados de libertad, $p\\approx0{,}0002$: se rechaza $H_0$ y Bonferroni indica que las tres medias son distintas entre sí.`,
  },
]
