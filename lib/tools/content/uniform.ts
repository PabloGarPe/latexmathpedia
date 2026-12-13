import type { ToolSection } from "../registry.ts"

export const uniformContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La uniforme continua en $[\\alpha,\\beta]$ reparte la probabilidad por igual en todo el intervalo: la probabilidad de un tramo solo depende de su longitud.

La calculadora da $P(X\\le x)$, $P(X\\ge x)$, $P(a\\le X\\le b)$ y el cuantil de una probabilidad, con la densidad dibujada.`,
  },
  {
    title: "Fórmulas",
    body: `$$f(x)=\\frac1{\\beta-\\alpha},\\qquad F(x)=\\frac{x-\\alpha}{\\beta-\\alpha}\\qquad(\\alpha\\le x\\le\\beta)$$

$$E[X]=\\frac{\\alpha+\\beta}{2},\\qquad \\operatorname{Var}(X)=\\frac{(\\beta-\\alpha)^2}{12},\\qquad F^{-1}(p)=\\alpha+p\\,(\\beta-\\alpha)$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Un autobús pasa cada 10 minutos y llegas a la parada en un momento al azar: la espera es uniforme en $[0,10]$.

**¿Probabilidad de esperar como mucho 3 minutos?**

$$P(X\\le 3)=\\frac{3-0}{10-0}=0{,}3$$

**¿Y entre 2 y 5 minutos?** $P(2\\le X\\le 5)=3/10=0{,}3$. La espera media es de 5 minutos.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando solo sabes que un valor está entre dos límites y no hay razón para preferir ninguna zona: errores de redondeo, instantes de llegada al azar. También es la base de la simulación: si $U$ es uniforme en $(0,1)$, $F^{-1}(U)$ tiene función de distribución $F$.`,
  },
]
