import type { ToolSection } from "../registry.ts"

export const studentContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La **t de Student** con $\\nu$ grados de libertad es la distribución del estadístico $\\dfrac{\\bar x-\\mu}{s/\\sqrt n}$ cuando se estima la desviación típica con la muestra ($\\nu=n-1$). Se parece a la normal estándar pero con colas más pesadas, tanto más cuanto menos grados de libertad.

Esta calculadora sustituye a la tabla de la t: obtiene $P(T\\le t)$, $P(T\\ge t)$ y $P(a\\le T\\le b)$ para cualquier $t$, y hace el camino inverso: dada una probabilidad, el valor $t$ que deja esa probabilidad a su izquierda (el **valor crítico** de los intervalos de confianza y los contrastes). Dibuja la curva con la zona calculada resaltada.`,
  },
  {
    title: "Fórmulas",
    body: `La densidad de la t con $\\nu$ grados de libertad es

$$f(t)=\\frac{\\Gamma\\!\\left(\\frac{\\nu+1}{2}\\right)}{\\sqrt{\\nu\\pi}\;\\Gamma\\!\\left(\\frac{\\nu}{2}\\right)}\\left(1+\\frac{t^2}{\\nu}\\right)^{-\\frac{\\nu+1}{2}}$$

Es simétrica respecto de 0, así que $P(T\\ge t)=P(T\\le -t)$ y $t_{\\nu;\\,1-p}=-t_{\\nu;\\,p}$. Tiene media 0 (si $\\nu>1$) y varianza $\\dfrac{\\nu}{\\nu-2}$ (si $\\nu>2$), siempre mayor que 1. Cuando $\\nu\\to\\infty$ tiende a la normal estándar.

La probabilidad de un intervalo es $P(a\\le T\\le b)=F_\\nu(b)-F_\\nu(a)$ con $F_\\nu$ la función de distribución; el cuantil $t_{\\nu;\\,p}$ es el valor con $F_\\nu(t)=p$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $\\nu=10$ grados de libertad:

**Valor crítico al 95 % bilateral.** Hay que dejar $2{,}5\\,\\%$ en cada cola, es decir, $p=0{,}975$: $t_{10;\\,0{,}975}=2{,}228139$. Comprobación: $P(T\\ge 2{,}228)=0{,}025006$.

**Probabilidad de una cola.** $P(T\\le -2{,}3)=0{,}022127$, que por simetría es $P(T\\ge 2{,}3)$.

**Probabilidad central.** $P(-1\\le T\\le 1)=0{,}659107$, menor que el $68{,}27\\,\\%$ de la normal: la t con pocos grados de libertad reparte más probabilidad en las colas.

Otros valores de la tabla que conviene reconocer, al $0{,}975$: $\\nu=5$ da $2{,}5706$, $\\nu=30$ da $2{,}0423$ y $\\nu=120$ da $1{,}9799$, ya muy cerca del $1{,}96$ de la normal.`,
  },
  {
    title: "Cuándo usarla",
    body: `Se usa la t en lugar de la normal siempre que la desviación típica de la población es **desconocida** y se sustituye por la de la muestra: en el intervalo de confianza de una media, en el contraste de una media y en la comparación de dos medias (los grados de libertad cambian según el caso). Con $n$ grande ($\\nu\\gtrsim 30$) la diferencia con la normal ya es pequeña.

En los grados de libertad hay que fijarse: para una media de $n$ datos son $n-1$. Para aplicar el valor crítico directamente tienes la [calculadora del intervalo de confianza de la media](/herramientas/intervalo-confianza-media) y la del [contraste de hipótesis para la media](/herramientas/contraste-hipotesis-media).`,
  },
]
