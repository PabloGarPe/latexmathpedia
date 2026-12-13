import type { ToolSection } from "../registry.ts"

export const eigenContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula el **polinomio característico**, los **autovalores** con sus multiplicidades, los **autovectores** y decide si la matriz es **diagonalizable**, dando $P$ y $D$. Los autovalores racionales y los de ecuaciones de segundo grado salen en forma exacta.`,
  },
  {
    title: "Fórmulas",
    body: `$$p(\\lambda)=\\det(\\lambda I-A),\\qquad (A-\\lambda I)v=0$$

La **multiplicidad algebraica** de $\\lambda$ es su multiplicidad como raíz de $p$; la **geométrica**, $\\dim\\ker(A-\\lambda I)$, siempre entre 1 y la algebraica. $A$ es diagonalizable si y solo si coinciden para todos los autovalores, y entonces

$$P^{-1}AP=D$$

con los autovectores en las columnas de $P$. Toda matriz real simétrica diagonaliza.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$$A=\\begin{pmatrix}4&1&0\\\\1&4&0\\\\0&0&2\\end{pmatrix},\\qquad p(\\lambda)=(\\lambda-5)(\\lambda-3)(\\lambda-2)$$

Los autovalores son $5$, $3$ y $2$, con autovectores $(1,1,0)$, $(1,-1,0)$ y $(0,0,1)$. Tres autovalores distintos en una matriz $3\\times 3$: diagonaliza, con $D=\\operatorname{diag}(5,3,2)$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En álgebra lineal, para potencias de matrices ($A^k=PD^kP^{-1}$), sistemas de ecuaciones diferenciales lineales o formas cuadráticas. Ojo: una matriz con un autovalor repetido puede no diagonalizar, como $\\begin{pmatrix}5&1\\\\0&5\\end{pmatrix}$.`,
  },
]
