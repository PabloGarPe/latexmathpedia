import type { ToolSection } from "../registry.ts"

export const poissonContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La distribución de Poisson cuenta cuántas veces ocurre un suceso en un intervalo fijo de tiempo o espacio cuando los sucesos son independientes y llegan a un ritmo medio constante $\\lambda$ (llamadas por hora, errores por página, defectos por metro). Se escribe $X\\sim P(\\lambda)$.

La calculadora da $P(X=k)$, las probabilidades acumuladas (menor o mayor que $k$, con o sin igualdad) y la de un rango $a\\le X\\le b$, con la tabla de valores y el gráfico de barras con la zona calculada resaltada.`,
  },
  {
    title: "Fórmulas",
    body: `La función de probabilidad es

$$P(X=k)=\\frac{e^{-\\lambda}\\,\\lambda^{k}}{k!},\\qquad k=0,1,2,\\dots$$

y las acumuladas se obtienen sumando términos:

$$P(X\\le k)=\\sum_{i=0}^{k}\\frac{e^{-\\lambda}\\,\\lambda^{i}}{i!},\\qquad P(X\\ge k)=1-P(X\\le k-1)$$

En la Poisson la media y la varianza coinciden: $E[X]=\\operatorname{Var}(X)=\\lambda$, y la desviación típica es $\\sqrt{\\lambda}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `A un servicio de atención llegan de media 3 correos por hora, así que $X\\sim P(3)$.

**¿Probabilidad de recibir exactamente 2 en una hora?**

$$P(X=2)=\\frac{e^{-3}\\,3^{2}}{2!}=\\frac{0{,}049787\\cdot 9}{2}=0{,}224042$$

**¿Probabilidad de recibir 5 o más?** Como la suma es infinita, se usa la complementaria:

$$P(X\\ge 5)=1-P(X\\le 4)=1-0{,}815263=0{,}184737$$

Hay casi un 18,5 % de probabilidad de una hora con 5 correos o más.`,
  },
  {
    title: "Cuándo usarla",
    body: `Es el modelo de los **sucesos raros e independientes**: el número de ocurrencias en el intervalo no tiene un máximo claro y la tasa media se mantiene. También aproxima a la binomial $B(n,p)$ cuando $n$ es grande y $p$ pequeña, tomando $\\lambda=np$ (una regla habitual es $n\\ge 30$ y $p\\le 0{,}1$).

Si el intervalo cambia de longitud, $\\lambda$ cambia en proporción: 3 correos por hora son $1{,}5$ cada media hora.`,
  },
]
