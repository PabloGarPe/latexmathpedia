import type { ToolSection } from "../registry.ts"

export const negativeBinomialContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La binomial negativa (o de Pascal) cuenta lo que hay que esperar hasta conseguir el $r$-ésimo éxito en pruebas independientes con probabilidad $p$. La variable puede contar los **ensayos** totales ($X=r,r+1,\\dots$) o solo los **fracasos** ($X=0,1,\\dots$), según el convenio de tu asignatura.

Obtienes $P(X=k)$, acumuladas y rangos, con media, varianza, tabla, gráfico y los pasos.`,
  },
  {
    title: "Fórmulas",
    body: `Contando ensayos, el último es un éxito y los otros $r-1$ se reparten entre los $k-1$ anteriores:

$$P(X=k)=\\binom{k-1}{r-1}p^{r}(1-p)^{k-r},\\qquad E[X]=\\frac rp$$

Contando fracasos:

$$P(X=k)=\\binom{k+r-1}{r-1}p^{r}(1-p)^{k},\\qquad E[X]=\\frac{r(1-p)}{p}$$

En ambos casos $\\operatorname{Var}(X)=r(1-p)/p^2$. Con $r=1$ es la geométrica.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Un comercial cierra una venta en cada visita con probabilidad $p=0{,}4$ y quiere cerrar $r=3$.

**¿Probabilidad de conseguir la tercera venta justo en la séptima visita?**

$$P(X=7)=\\binom{6}{2}0{,}4^{3}\\,0{,}6^{4}=15\\cdot 0{,}064\\cdot 0{,}1296=0{,}124416$$

El número medio de visitas es $r/p=7{,}5$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando fijas **cuántos éxitos** quieres y lo aleatorio es cuánto tardas. Es la «inversa» de la binomial: allí fijas los ensayos y cuentas éxitos. De hecho, que el $r$-ésimo éxito llegue en el ensayo $n$ o antes equivale a tener al menos $r$ éxitos en $n$ pruebas.`,
  },
]
