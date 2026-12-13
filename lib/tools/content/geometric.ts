import type { ToolSection } from "../registry.ts"

export const geometricContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La distribución geométrica modela cuánto hay que repetir un experimento de Bernoulli, con probabilidad de éxito $p$, hasta que sale el primer éxito. Según el libro, la variable cuenta los **ensayos** necesarios ($X=1,2,3,\\dots$) o los **fracasos** previos ($X=0,1,2,\\dots$): elige la convención en el desplegable.

La calculadora da $P(X=k)$, las acumuladas y los rangos, con media, varianza, tabla, gráfico y los pasos.`,
  },
  {
    title: "Fórmulas",
    body: `Contando ensayos:

$$P(X=k)=p\\,(1-p)^{k-1},\\qquad E[X]=\\frac1p,\\qquad \\operatorname{Var}(X)=\\frac{1-p}{p^2}$$

Contando fracasos:

$$P(X=k)=p\\,(1-p)^{k},\\qquad E[X]=\\frac{1-p}{p}$$

La varianza es la misma en las dos. La cola tiene forma cerrada: contando ensayos, $P(X>k)=(1-p)^k$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Una pieza sale defectuosa con probabilidad $p=0{,}2$ y se revisan de una en una.

**¿Probabilidad de que la primera defectuosa sea la tercera?**

$$P(X=3)=0{,}2\\cdot 0{,}8^{2}=0{,}128$$

**¿Probabilidad de necesitar más de 5 revisiones?** Significa que las 5 primeras salen bien:

$$P(X>5)=0{,}8^{5}=0{,}32768$$`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando los ensayos son independientes, $p$ no cambia y preguntas **cuándo** llega el primer éxito. Es la única distribución discreta **sin memoria**: haber fallado 10 veces no hace más probable el éxito en la siguiente, $P(X>s+t\\mid X>s)=P(X>t)$.

Si esperas varios éxitos, usa la binomial negativa; si fijas el número de ensayos y cuentas éxitos, la binomial.`,
  },
]
