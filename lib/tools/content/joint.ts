import type { ToolSection } from "../registry.ts"

export const jointContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `A partir de la **tabla de probabilidades conjuntas** de un vector aleatorio discreto $(X,Y)$ calcula las distribuciones **marginales** y **condicionadas**, las esperanzas y varianzas, la **covarianza** y el coeficiente de **correlación**, la regresión $E[Y\\mid X=x]$, si $X$ e $Y$ son **independientes** y la distribución de la suma $X+Y$.`,
  },
  {
    title: "Fórmulas",
    body: `$$P(X=x)=\\sum_yP(x,y),\\qquad P(Y=y\\mid X=x)=\\frac{P(x,y)}{P(X=x)}$$
$$\\mathrm{Cov}(X,Y)=E[XY]-E[X]E[Y],\\qquad \\rho=\\frac{\\mathrm{Cov}(X,Y)}{\\sigma_X\\sigma_Y}$$

$X$ e $Y$ son independientes si y solo si $P(x,y)=P(x)P(y)$ para todas las casillas; entonces $\\mathrm{Cov}=0$, pero una covarianza nula **no** implica independencia.`,
  },
  {
    title: "Cómo escribir la tabla",
    body: `La primera fila son los valores de $Y$ (empieza en la primera columna de probabilidades, sin nada delante) y cada fila siguiente empieza con el valor de $X$ seguido de sus probabilidades. Por ejemplo, \`0 1\` / \`0 0,4 0,1\` / \`1 0,1 0,4\` es un vector con $\\rho=0{,}6$.`,
  },
]
