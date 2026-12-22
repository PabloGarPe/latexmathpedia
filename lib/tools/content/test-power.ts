import type { ToolSection } from "../registry.ts"

export const testPowerContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Para un contraste de la media de una normal con $\\sigma$ conocida, la **región crítica**, la **potencia** $1-\\beta$ en una media alternativa $\\mu_1$, la **función de potencia** dibujada para todo $\\mu$, el **tamaño de muestra** que alcanza una potencia dada y el **p-valor** de una media observada.`,
  },
  {
    title: "Fórmulas",
    body: `Con $SE=\\sigma/\\sqrt n$, para $H_1:\\mu>\\mu_0$ se rechaza si $\\bar X>\\mu_0+z_{1-\\alpha}SE$ y la potencia en $\\mu_1$ es $1-\\Phi\\!\\left(\\dfrac{\\mu_0+z_{1-\\alpha}SE-\\mu_1}{SE}\\right)$; en el contraste bilateral se rechaza fuera de $\\mu_0\\pm z_{1-\\alpha/2}SE$. El **tamaño** es la probabilidad de rechazar bajo $\\mu_0$ y siempre vale $\\alpha$; $\\beta$ es la probabilidad del error de tipo II. Cuando $H_1$ es la simple $\\mu=\\mu_1$, la región unilateral es la del **lema de Neyman-Pearson**: el test más potente de tamaño $\\alpha$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $\\mu_0=0$, $\\mu_1=0{,}5$, $\\sigma=1$, $n=25$ y $\\alpha=0{,}05$ unilateral: se rechaza si $\\bar X>1{,}645/5=0{,}329$ y la potencia es $1-\\Phi(-0{,}855)\\approx0{,}804$. Para potencia 0,8 hacen falta $n\\ge25$ (con $\\delta=0{,}5\\sigma$: $n=\\left((z_\\alpha+z_\\beta)\\sigma/\\delta\\right)^2\\approx24{,}7$).`,
  },
]
