import type { ToolSection } from "../registry.ts"

export const nonlinearPhaseContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dibuja el **retrato de fases** de un sistema autónomo del plano $x'=F(x,y)$, $y'=G(x,y)$ con el campo vectorial, las **nulclinas** y las órbitas: unas de ejemplo y las que trazas al pulsar en el dibujo. Busca los **puntos de equilibrio** con el método de Newton y los clasifica **linealizando**: calcula la jacobiana en cada uno y la pasa por el mismo clasificador que los [campos lineales en el plano](/herramientas/clasificacion-campos-lineales-plano). En las sillas dibuja las **separatrices**.`,
  },
  {
    title: "Linealización",
    body: `En un equilibrio $(x^*,y^*)$, con $F(x^*,y^*)=G(x^*,y^*)=0$, el sistema se parece a $u'=J\\,u$ con

$$J=\\begin{pmatrix}F_x&F_y\\\\G_x&G_y\\end{pmatrix}_{(x^*,y^*)}.$$

Si $J$ es **hiperbólica** (sin autovalores de parte real nula), el teorema de **Hartman-Grobman** asegura que, cerca del punto, el retrato es topológicamente el de la linealización: nodo, silla, nodo de transición o foco. Si la linealización es un **centro** o tiene un **autovalor nulo**, no decide. Hay que estudiarlo con una **integral primera** (Tema 11) o una función de Lyapunov.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El modelo de **especies en competencia** $x'=x(3-x-2y)$, $y'=y(2-x-y)$ tiene cuatro equilibrios:

- $(0,0)$, con autovalores $3$ y $2$: **nodo inestable**.
- $(3,0)$, con autovalores $-3$ y $-1$: **nodo estable**.
- $(0,2)$, con autovalores $-1$ y $-2$: **nodo estable**.
- $(1,1)$, con $J=\\begin{pmatrix}-1&-2\\\\-1&-1\\end{pmatrix}$, $\\det J=-1<0$ y autovalores $-1\\pm\\sqrt2$: **silla**.

La separatriz estable de la silla divide el cuadrante: según el lado en que se empiece, se extingue una especie u otra (exclusión competitiva).`,
  },
  {
    title: "Cuándo usarla",
    body: `Para estudiar sistemas no lineales de los Temas 10 y 11, como el péndulo, los modelos de poblaciones u osciladores no lineales, y ver los atractores, los repulsores y las órbitas periódicas. Las órbitas son numéricas (Runge-Kutta 4), así que cerca de un centro no lineal pueden abrirse un poco: la clasificación de la tabla es la que manda.`,
  },
]
