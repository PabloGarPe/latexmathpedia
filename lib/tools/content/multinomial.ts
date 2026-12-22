import type { ToolSection } from "../registry.ts"

export const multinomialContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La probabilidad de un resultado de la **distribución multinomial**: en $n$ pruebas independientes con $m$ categorías de probabilidades $p_1,\\dots,p_m$, que la categoría $i$ salga exactamente $k_i$ veces. Muestra también las medias, varianzas y covarianzas de las componentes.`,
  },
  {
    title: "Fórmulas",
    body: `$$P(X_1=k_1,\\dots,X_m=k_m)=\\frac{n!}{k_1!\\cdots k_m!}\\,p_1^{k_1}\\cdots p_m^{k_m},\\qquad n=\\sum k_i$$

Cada componente es $X_i\\sim B(n,p_i)$, con $E[X_i]=np_i$ y $\\mathrm{Var}(X_i)=np_i(1-p_i)$, pero **no son independientes**: $\\mathrm{Cov}(X_i,X_j)=-np_ip_j<0$ porque $\\sum X_i=n$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $p=(0{,}5;\\,0{,}3;\\,0{,}2)$ y $n=4$, la probabilidad de $(2,1,1)$ es $\\frac{4!}{2!\\,1!\\,1!}\\cdot0{,}5^2\\cdot0{,}3\\cdot0{,}2=12\\cdot0{,}015=0{,}18$.`,
  },
]
