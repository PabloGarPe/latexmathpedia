import type { ToolSection } from "../registry.ts"

export const planarFieldContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Clasifica el campo lineal $x'=Ax$ con $A$ una matriz $2\\times 2$, como en el Tema 14 y la guía de clasificación: **traza**, **determinante**, **discriminante** y autovalores, el **tipo** (nodo, silla, nodo de transición, foco, centro, recta de puntos singulares o cero doble), la **forma de Jordan** con su cambio de base, los **subespacios** estable, inestable y central, y el **retrato de fases**. Las cuentas son exactas, también con raíces cuadradas, y las órbitas salen de la solución explícita $x(t)=e^{tA}x_0$. Pulsa en el retrato para trazar la órbita que pasa por un punto.`,
  },
  {
    title: "Cómo se clasifica",
    body: `Con $T=\\operatorname{tr}A$ y $D=\\det A$, los autovalores son las raíces de $\\lambda^2-T\\lambda+D=0$:

$$\\lambda=\\frac{T\\pm\\sqrt{T^2-4D}}{2}$$

- $D<0$: **silla** (reales de distinto signo).
- $D>0$ y $T^2-4D>0$: **nodo**, estable si $T<0$ e inestable si $T>0$.
- $D>0$ y $T^2-4D=0$: **nodo de transición**; si $A=\\lambda I$, **estrella**.
- $D>0$ y $T^2-4D<0$: **foco** si $T\\neq 0$ y **centro** si $T=0$.
- $D=0$: hay un autovalor nulo y una **recta de puntos singulares**; si además $T=0$ y $A\\neq 0$, **cero doble**.

El campo es **hiperbólico** cuando ningún autovalor tiene parte real nula: nodos, sillas, nodos de transición y focos.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $A=\\begin{pmatrix}-1&-2\\\\2&-1\\end{pmatrix}$. Entonces $T=-2$, $D=5$ y $T^2-4D=-16<0$, así que los autovalores son complejos, $\\lambda=-1\\pm 2i$. Como $T<0$ es un **foco estable**: las órbitas son espirales que van al origen. En $(1,0)$ la velocidad es $(-1,2)$, con la segunda componente positiva, así que giran en sentido **antihorario**.

La forma real de Jordan es $J=\\begin{pmatrix}-1&-2\\\\2&-1\\end{pmatrix}$, que aquí coincide con $A$. Con $v=u+iw$ autovector de $-1+2i$, $P=(w\\mid u)$ cumple $P^{-1}AP=J$. El subespacio estable es todo el plano.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar una clasificación hecha a mano, ver cómo cambia el retrato al mover una entrada de la matriz o situar la matriz en el **diagrama traza-determinante**. Es también la base de los sistemas no lineales: cerca de un equilibrio hiperbólico, el retrato es el de su jacobiana (teorema de Hartman-Grobman). Para eso está el [retrato de fases no lineal](/herramientas/retrato-de-fases-no-lineal).`,
  },
]
