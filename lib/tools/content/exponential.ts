import type { ToolSection } from "../registry.ts"

export const exponentialContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La distribución exponencial de tasa $\\lambda$ modela el **tiempo de espera** hasta el siguiente suceso cuando los sucesos llegan al azar a un ritmo constante: el tiempo entre dos llamadas, la vida de un componente sin desgaste.

Calcula $P(X\\le x)$, $P(X\\ge x)$, $P(a\\le X\\le b)$ y cuantiles, con la curva de densidad sombreada.`,
  },
  {
    title: "Fórmulas",
    body: `$$f(x)=\\lambda e^{-\\lambda x},\\qquad F(x)=1-e^{-\\lambda x}\\qquad (x\\ge 0)$$

$$E[X]=\\frac1\\lambda,\\qquad \\operatorname{Var}(X)=\\frac1{\\lambda^2},\\qquad F^{-1}(p)=-\\frac{\\ln(1-p)}{\\lambda}$$

Ojo con la notación: algunos libros la parametrizan con la media $\\theta=1/\\lambda$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Entre dos peticiones a un servidor pasan de media 2 segundos, así que $\\lambda=0{,}5$.

**¿Probabilidad de que la siguiente llegue antes de 3 segundos?**

$$P(X\\le 3)=1-e^{-0{,}5\\cdot 3}=0{,}776870$$

**¿Cuál es la mediana?**

$$F^{-1}(0{,}5)=\\frac{\\ln 2}{0{,}5}=1{,}38629\\text{ s}$$

Es menor que la media (2 s) porque la distribución tiene una cola larga a la derecha.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para tiempos entre sucesos de un proceso de Poisson: si el número de sucesos por unidad de tiempo es $P(\\lambda)$, la espera entre ellos es exponencial de tasa $\\lambda$. No tiene memoria: $P(X>s+t\\mid X>s)=P(X>t)$, así que no sirve para piezas que se desgastan.`,
  },
]
