import type { ToolSection } from "../registry.ts"

export const normalContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La distribución normal $X\\sim N(\\mu,\\sigma)$ es la «campana de Gauss»: describe magnitudes que se agrupan alrededor de una media $\\mu$ con una dispersión $\\sigma$ (notas, alturas, errores de medida).

Esta calculadora obtiene la probabilidad de que $X$ sea menor o igual que un valor, mayor o igual, o esté entre dos valores, y también hace el camino inverso: dado una probabilidad, el valor $x$ que deja esa probabilidad a su izquierda (**cuantil** o percentil). Muestra el valor tipificado $z$ y dibuja la campana con la zona resaltada, sin tablas.`,
  },
  {
    title: "Fórmulas",
    body: `Para usar la tabla de la normal estándar se **tipifica**: $Z=\\dfrac{X-\\mu}{\\sigma}\\sim N(0,1)$. Con la función de distribución de la normal estándar $\\Phi$:

$$P(X\\le x)=\\Phi\\!\\left(\\frac{x-\\mu}{\\sigma}\\right),\\qquad P(X\\ge x)=1-\\Phi\\!\\left(\\frac{x-\\mu}{\\sigma}\\right)$$

$$P(a\\le X\\le b)=\\Phi\\!\\left(\\frac{b-\\mu}{\\sigma}\\right)-\\Phi\\!\\left(\\frac{a-\\mu}{\\sigma}\\right)$$

Por simetría, $\\Phi(-z)=1-\\Phi(z)$. La densidad es $f(x)=\\dfrac{1}{\\sigma\\sqrt{2\\pi}}\\,e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}$. Para el cuantil se invierte: $x=\\mu+\\sigma\\,\\Phi^{-1}(p)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Las notas de un examen siguen una $N(6{,}5;\\,1{,}5)$.

**¿Probabilidad de sacar 8 o más?** Se tipifica: $z=\\dfrac{8-6{,}5}{1{,}5}=1$, y

$$P(X\\ge 8)=P(Z\\ge 1)=1-\\Phi(1)=1-0{,}841345=0{,}158655$$

Un 15,87 % del grupo llega a 8.

**¿Entre qué nota está el 90 % de quienes sacan menos?** Es el cuantil $p=0{,}9$: $\\Phi^{-1}(0{,}9)=1{,}281552$, luego $x=6{,}5+1{,}5\\cdot 1{,}281552=8{,}422327$.

**¿Probabilidad de estar entre 5 y 8?** Son $z=-1$ y $z=1$, es decir, una desviación típica a cada lado de la media: $P(5\\le X\\le 8)=0{,}682689$ (la «regla del 68 %»).`,
  },
  {
    title: "Valores que conviene recordar",
    body: `Alrededor de la media, en una normal cualquiera: el 68,27 % de los valores está a menos de $1\\sigma$, el 95,45 % a menos de $2\\sigma$ y el 99,73 % a menos de $3\\sigma$. Los cuantiles más usados de la normal estándar son $z_{0{,}95}=1{,}6449$, $z_{0{,}975}=1{,}9600$ y $z_{0{,}995}=2{,}5758$, que dan los intervalos de confianza del 90 %, 95 % y 99 %.

La desviación típica $\\sigma$ debe ser positiva. En probabilidades de colas muy lejanas (más allá de $\\pm 8\\sigma$) el resultado se muestra en notación científica.`,
  },
]
