import type { ToolSection } from "../registry.ts"

export const meanTestContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Un **contraste de hipótesis para la media** decide si los datos de una muestra son compatibles con que la media de la población valga un valor $\\mu_0$. Se plantean una **hipótesis nula** $H_0:\\mu=\\mu_0$ y una **alternativa** $H_1$ (bilateral $\\mu\\ne\\mu_0$, o unilateral $\\mu<\\mu_0$ / $\\mu>\\mu_0$), y se rechaza $H_0$ cuando la muestra sería demasiado improbable si fuera cierta.

La calculadora parte de $\\bar x$, la desviación típica y $n$, calcula el **estadístico** (z con $\\sigma$ conocida; t de Student con $n-1$ grados de libertad con la de la muestra), el **p-valor**, el **valor crítico** y la **decisión** al nivel de significación $\\alpha$ elegido, y dibuja la distribución con la región de rechazo sombreada y el estadístico marcado.`,
  },
  {
    title: "Fórmulas",
    body: `$$z=\\frac{\\bar x-\\mu_0}{\\sigma/\\sqrt n}\\ \\sim N(0,1),\\qquad t=\\frac{\\bar x-\\mu_0}{s/\\sqrt n}\\ \\sim t_{n-1}$$

El **p-valor** es la probabilidad, si $H_0$ fuera cierta, de obtener un estadístico tan extremo como el observado: $2\\,P(T\\ge |t|)$ en el bilateral, $P(T\\le t)$ si $H_1:\\mu<\\mu_0$ y $P(T\\ge t)$ si $H_1:\\mu>\\mu_0$.

**Regla de decisión**: se rechaza $H_0$ si $p<\\alpha$, o lo que es lo mismo, si el estadístico cae en la región crítica: $|t|>t_{n-1;\\,1-\\alpha/2}$ (bilateral), $t<-t_{n-1;\\,1-\\alpha}$ (cola izquierda) o $t>t_{n-1;\\,1-\\alpha}$ (cola derecha).`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Un fabricante asegura que sus bombillas duran $\\mu_0=50$ horas. En una muestra de $n=36$ la media es $\\bar x=52$ con $s=8$. ¿Es distinta de 50 con $\\alpha=0{,}05$?

$H_0:\\mu=50$ frente a $H_1:\\mu\\ne 50$. Como no se conoce $\\sigma$, el estadístico es una t con 35 grados de libertad:

$$t=\\frac{52-50}{8/\\sqrt{36}}=\\frac{2}{1{,}3333}=1{,}5$$

Valor crítico $t_{35;\\,0{,}975}=2{,}0301$ y p-valor $2\\,P(T_{35}\\ge 1{,}5)=0{,}1426$. Como $1{,}5<2{,}0301$ (y $p\\ge 0{,}05$), **no se rechaza $H_0$**: los datos no son suficientes para decir que la duración difiere de 50 horas.

Con $\\sigma=12$ conocida, $n=64$, $\\bar x=103$ y $\\mu_0=100$ frente a $\\mu>100$: $z=\\dfrac{3}{12/8}=2$, $p=P(Z\\ge 2)=0{,}02275<0{,}05$, y sí se rechaza.`,
  },
  {
    title: "Cómo leer el resultado",
    body: `**No rechazar $H_0$ no prueba que sea cierta**: solo que la muestra no aporta evidencia suficiente en su contra. Rechazarla tampoco mide la importancia del efecto: con $n$ muy grande, diferencias minúsculas salen «significativas».

El p-valor depende de la alternativa elegida (el unilateral es la mitad del bilateral cuando el estadístico va en la dirección de $H_1$): decide $H_1$ **antes** de mirar los datos. El nivel $\\alpha$ es la probabilidad de rechazar una $H_0$ verdadera (error de tipo I); los habituales son $0{,}05$ y $0{,}01$. Para el intervalo correspondiente, usa la [calculadora del intervalo de confianza de la media](/herramientas/intervalo-confianza-media).`,
  },
]
