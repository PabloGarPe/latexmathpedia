import type { ToolSection } from "../registry.ts"

export const orderStatisticsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La distribución del **estadígrafo de orden** $X_{(k)}$ (el $k$-ésimo menor valor) de una muestra aleatoria simple de tamaño $n$: probabilidades acumuladas, esperanza y varianza, y las densidades del mínimo, del máximo y de la posición elegida.`,
  },
  {
    title: "Fórmulas",
    body: `$$P(X_{(k)}\\le x)=\\sum_{j=k}^{n}\\binom nj F(x)^j\\,(1-F(x))^{n-j},\\qquad f_{(k)}(x)=\\frac{n!}{(k-1)!\\,(n-k)!}F(x)^{k-1}\\,(1-F(x))^{n-k}f(x)$$

Casos especiales: $F_{(n)}=F^n$ (máximo) y $F_{(1)}=1-(1-F)^n$ (mínimo). En $U(0,1)$, $X_{(k)}\\sim\\mathrm{Beta}(k,n-k+1)$ con $E[X_{(k)}]=k/(n+1)$; en una exponencial de tasa $\\lambda$, $E[X_{(k)}]=\\frac1\\lambda\\sum_{i=1}^{k}\\frac1{n-i+1}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En una muestra de 5 uniformes en $[0,1]$, el segundo menor valor tiene esperanza $2/6=0{,}333$ y $P(X_{(2)}\\le0{,}3)=\\sum_{j=2}^{5}\\binom5j0{,}3^j0{,}7^{5-j}\\approx0{,}4718$.`,
  },
]
