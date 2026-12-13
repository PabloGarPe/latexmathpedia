import type { ToolSection } from "../registry.ts"

export const proportionIntervalContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Un **intervalo de confianza para una proporción** estima, a partir de una muestra, el porcentaje $p$ de una población que cumple una característica (votantes de un partido, piezas defectuosas, aprobados…). Si en una muestra de $n$ individuos hay $x$ que la cumplen, la mejor estimación es $\\hat p=x/n$, y el intervalo indica cuánto puede alejarse $p$ de ella con la confianza elegida.

La calculadora ofrece dos métodos: la **aproximación normal** (la que se explica en clase) y el intervalo de **Wilson**, que se comporta mejor con muestras pequeñas o proporciones cercanas a 0 o 1. Muestra los dos para que los compares, el margen de error y la zona sobre la recta de 0 a 1.`,
  },
  {
    title: "Fórmulas",
    body: `**Aproximación normal (Wald)**, con $\\hat p=x/n$:

$$\\hat p\;\\pm\;z_{1-\\alpha/2}\\sqrt{\\frac{\\hat p\\,(1-\\hat p)}{n}}$$

**Wilson**:

$$\\frac{\\hat p+\\dfrac{z^2}{2n}}{1+\\dfrac{z^2}{n}}\;\\pm\;\\frac{z}{1+\\dfrac{z^2}{n}}\\sqrt{\\frac{\\hat p(1-\\hat p)}{n}+\\frac{z^2}{4n^2}}$$

con $z=z_{1-\\alpha/2}$ el cuantil de la normal estándar ($1{,}6449$ al 90 %, $1{,}96$ al 95 % y $2{,}5758$ al 99 %). La aproximación normal es aceptable si $n\\hat p\\ge 5$ y $n(1-\\hat p)\\ge 5$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En una encuesta a $n=100$ personas, $x=45$ dicen que usan el transporte público: $\\hat p=0{,}45$. Intervalo al 95 %:

$$\\sqrt{\\frac{0{,}45\\cdot 0{,}55}{100}}=0{,}04975,\\qquad \\text{margen}=1{,}96\\cdot 0{,}04975=0{,}0975$$

$$\\hat p\\pm 0{,}0975=(0{,}3525;\\ 0{,}5475)$$

Es decir, entre un 35,2 % y un 54,8 %. Con Wilson sale $(0{,}3561;\\ 0{,}5476)$, casi lo mismo porque $n$ es grande y $\\hat p$ no es extrema.

Con una muestra pequeña la diferencia se nota: con $x=1$ de $n=12$, la aproximación normal da $(-0{,}073;\\ 0{,}240)$, un límite inferior imposible (se recorta a 0), mientras que Wilson da $(0{,}0149;\\ 0{,}3539)$.`,
  },
  {
    title: "Cuándo usar cada método",
    body: `Usa la **aproximación normal** si tu asignatura lo pide y se cumplen las condiciones de arriba. Si hay pocos éxitos o pocos fracasos, o $\\hat p$ está cerca de 0 o de 1, usa **Wilson**: nunca se sale de $[0,1]$ y su cobertura real se acerca más a la confianza pedida.

Recuerda que el margen de error solo recoge el azar del muestreo: una muestra no aleatoria o preguntas sesgadas producen errores que ningún intervalo corrige. Para el tamaño de muestra que necesitarías para un margen dado se despeja $n$ del margen: $n=\\dfrac{z^2\\,\\hat p(1-\\hat p)}{E^2}$.`,
  },
]
