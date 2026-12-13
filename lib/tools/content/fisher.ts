import type { ToolSection } from "../registry.ts"

export const fisherContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La distribución **F de Fisher-Snedecor** con $\\nu_1$ y $\\nu_2$ grados de libertad es el cociente de dos varianzas muestrales normalizadas. Es la de los contrastes de igualdad de varianzas, el ANOVA y la significación de una regresión.

Calcula probabilidades por las dos colas, entre dos valores y los valores críticos que salen en las tablas.`,
  },
  {
    title: "Fórmulas",
    body: `Si $U\\sim\\chi^2_{\\nu_1}$ y $V\\sim\\chi^2_{\\nu_2}$ son independientes,

$$F=\\frac{U/\\nu_1}{V/\\nu_2}\\sim F_{\\nu_1,\\nu_2}$$

$$E[F]=\\frac{\\nu_2}{\\nu_2-2}\\ (\\nu_2>2),\\qquad \\operatorname{Var}(F)=\\frac{2\\nu_2^2(\\nu_1+\\nu_2-2)}{\\nu_1(\\nu_2-2)^2(\\nu_2-4)}\\ (\\nu_2>4)$$

La cola izquierda de las tablas se obtiene invirtiendo los grados: $F_{\\nu_1,\\nu_2;\\,\\alpha}=1/F_{\\nu_2,\\nu_1;\\,1-\\alpha}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**Valor crítico de $F_{5,10}$ al 5 %** (el que deja un 0,95 a su izquierda):

$$F_{5,10;\\,0{,}95}=3{,}32583$$

**Valor que deja un 0,05 a la izquierda**, con la propiedad del inverso:

$$F_{5,10;\\,0{,}05}=\\frac{1}{F_{10,5;\\,0{,}95}}=\\frac{1}{4{,}73506}=0{,}211190$$`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comparar dos varianzas de poblaciones normales: $s_1^2/s_2^2$ sigue una $F_{n_1-1,\\,n_2-1}$ si $\\sigma_1=\\sigma_2$. También decide en el análisis de la varianza si las medias de varios grupos difieren. Es muy sensible a que los datos no sean normales.`,
  },
]
