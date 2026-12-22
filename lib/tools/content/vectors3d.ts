import type { ToolSection } from "../registry.ts"

export const vectors3dContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Con dos vectores de $\\mathbb{R}^3$: producto escalar, **producto vectorial**, normas, ángulo, áreas del paralelogramo y del triángulo, proyección y si son ortogonales o paralelos. Con tres: el **producto mixto** $[a,b,c]=a\\cdot(b\\times c)$, el volumen del paralelepípedo y del tetraedro, si son coplanarios y qué orientación tiene la base. Además, clasifica una **forma cuadrática** $Q(x)=x^TAx$ por la signatura de su matriz simétrica.`,
  },
  {
    title: "Fórmulas",
    body: `$a\\times b=(a_2b_3-a_3b_2,\\ a_3b_1-a_1b_3,\\ a_1b_2-a_2b_1)$ es ortogonal a $a$ y $b$ y cumple $|a\\times b|=|a||b|\\sin\\theta$ (el área del paralelogramo). El producto mixto es el determinante de la matriz de filas $a,b,c$: su valor absoluto es el volumen del paralelepípedo y vale 0 si y solo si los vectores son coplanarios; su signo da la orientación. Una forma cuadrática es **definida positiva** si todos los autovalores de $A$ son positivos (equivalentemente, los menores principales dominantes, por el criterio de Sylvester), **definida negativa** si todos son negativos, **degenerada** si $\\det A=0$ e **indefinida** si hay autovalores de los dos signos.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $a=(1,0,0)$ y $b=(0,1,0)$ el producto vectorial es $(0,0,1)$ y el área del paralelogramo, 1. Con $a=(1,0,0)$, $b=(0,1,0)$ y $c=(0,0,2)$ el producto mixto es 2: forman una base directa y el tetraedro tiene volumen $2/6$. La forma de matriz $\\begin{pmatrix}2&1\\\\1&2\\end{pmatrix}$ tiene autovalores 1 y 3: es definida positiva.`,
  },
]
