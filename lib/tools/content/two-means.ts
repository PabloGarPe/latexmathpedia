import type { ToolSection } from "../registry.ts"

export const twoMeansContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Compara las **medias de dos poblaciones** a partir de dos muestras independientes. Con los datos resumidos de cada una ($\\bar x$, desviación típica y $n$) calcula el **intervalo de confianza de la diferencia** $\\mu_1-\\mu_2$ y el **contraste** de $H_0:\\mu_1-\\mu_2=d_0$ (casi siempre $d_0=0$, «las medias son iguales»), con estadístico, p-valor, valor crítico, región de rechazo y decisión.

Hay tres variantes: **Welch** (varianzas desconocidas y posiblemente distintas, la opción más segura), **varianzas iguales** (varianza combinada) y **$\\sigma$ conocidas** (normal).`,
  },
  {
    title: "Fórmulas",
    body: `La diferencia observada es $\\bar x_1-\\bar x_2$, y el estadístico del contraste $\\dfrac{(\\bar x_1-\\bar x_2)-d_0}{\\text{EE}}$ con

- **Welch**: $\\text{EE}=\\sqrt{\\dfrac{s_1^2}{n_1}+\\dfrac{s_2^2}{n_2}}$, t con grados $\\nu=\\dfrac{\\left(\\frac{s_1^2}{n_1}+\\frac{s_2^2}{n_2}\\right)^2}{\\frac{(s_1^2/n_1)^2}{n_1-1}+\\frac{(s_2^2/n_2)^2}{n_2-1}}$ (no suelen ser enteros).
- **Varianzas iguales**: $\\text{EE}=s_p\\sqrt{\\dfrac1{n_1}+\\dfrac1{n_2}}$ con $s_p^2=\\dfrac{(n_1-1)s_1^2+(n_2-1)s_2^2}{n_1+n_2-2}$, t con $n_1+n_2-2$ grados.
- **$\\sigma$ conocidas**: $\\text{EE}=\\sqrt{\\dfrac{\\sigma_1^2}{n_1}+\\dfrac{\\sigma_2^2}{n_2}}$, normal estándar.

El intervalo es $(\\bar x_1-\\bar x_2)\\pm c\\cdot\\text{EE}$ con $c$ el valor crítico bilateral al nivel de confianza elegido; el contraste usa $\\alpha=1-\\text{confianza}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Dos grupos: $\\bar x_1=52$, $s_1=8$, $n_1=36$ y $\\bar x_2=48$, $s_2=10$, $n_2=40$. Con Welch:

$$\\text{EE}=\\sqrt{\\frac{64}{36}+\\frac{100}{40}}=2{,}0683,\\qquad \\nu=73{,}04,\\qquad t=\\frac{4}{2{,}0683}=1{,}934$$

Con $95\\,\\%$ de confianza, $t_{73{,}04;\\,0{,}975}=1{,}9930$ y el intervalo de $\\mu_1-\\mu_2$ es $(-0{,}1220,\\ 8{,}1220)$. El p-valor bilateral es $0{,}0570>0{,}05$: **no se rechaza** que las medias sean iguales (el intervalo contiene el 0, lo que equivale a lo mismo).

Con varianzas iguales sale $p=0{,}0598$ y con $\\sigma$ conocidas $p=0{,}0531$: aquí las tres variantes concluyen lo mismo, pero no siempre pasa.`,
  },
  {
    title: "Cómo elegir y qué vigilar",
    body: `Si no tienes motivo claro para suponer varianzas iguales, usa **Welch**: pierde muy poco cuando son iguales y evita errores cuando no. La variante de $\\sigma$ conocidas solo tiene sentido si esas desviaciones vienen dadas por el enunciado o por mucha información previa.

Estas fórmulas suponen **muestras independientes** (no son medidas repetidas sobre las mismas personas) y poblaciones aproximadamente normales, o muestras grandes. Para una sola muestra, mira el [intervalo de confianza de una media](/herramientas/intervalo-confianza-media) y el [contraste de una media](/herramientas/contraste-hipotesis-media).`,
  },
]
