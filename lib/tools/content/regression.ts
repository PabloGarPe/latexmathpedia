import type { ToolSection } from "../registry.ts"

export const regressionContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Ajusta por **mínimos cuadrados** la recta $y=a+bx$ a una nube de puntos. Obtienes la pendiente y la ordenada, la correlación $r$, el coeficiente de determinación $R^2$, el error residual, el contraste de la pendiente, predicciones, el diagrama de dispersión y la tabla de residuos.`,
  },
  {
    title: "Fórmulas",
    body: `$$S_{xx}=\\sum(x_i-\\bar x)^2,\\quad S_{xy}=\\sum(x_i-\\bar x)(y_i-\\bar y),\\quad b=\\frac{S_{xy}}{S_{xx}},\\quad a=\\bar y-b\\bar x$$

$$r=\\frac{S_{xy}}{\\sqrt{S_{xx}S_{yy}}},\\qquad R^2=r^2,\\qquad s_e=\\sqrt{\\frac{\\sum(y_i-\\hat y_i)^2}{n-2}}$$

Para $H_0:b=0$ se usa $t=\\dfrac{b}{s_e/\\sqrt{S_{xx}}}$ con $n-2$ grados de libertad.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con los puntos $(1;2{,}1)$, $(2;3{,}9)$, $(3;6{,}2)$, $(4;7{,}8)$, $(5;10{,}1)$ y $(6;12{,}2)$ la recta es

$$y=-0{,}02+2{,}02\\,x,\\qquad r=0{,}999105,\\qquad R^2=0{,}998211$$

La predicción en $x_0=7$ es $y=14{,}12$. Casi toda la variación de $y$ queda explicada por la recta.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando la relación entre dos variables parece lineal: míralo primero en el diagrama. Predecir lejos del rango de los datos (extrapolar) no es fiable, una correlación alta no implica causa y un solo dato atípico puede cambiar mucho la recta.`,
  },
]
