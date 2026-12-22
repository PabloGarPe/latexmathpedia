import type { ToolSection } from "../registry.ts"

export const basicSolutionsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Pasa un programa lineal a **forma estándar** con variables de holgura y exceso, enumera **todas las soluciones básicas** y marca cuáles son factibles: esas son exactamente los **puntos extremos** (vértices) de la región factible. Indica cuáles son degeneradas y cuál da el mejor valor de $z$.`,
  },
  {
    title: "Cómo se obtienen",
    body: `Con $A\\mathbf{x}=\\mathbf{b}$, $\\mathbf{x}\\ge0$ y $A$ de $m$ filas, una **base** es un conjunto de $m$ columnas linealmente independientes $B$; la solución básica es $\\mathbf{x}_B=B^{-1}\\mathbf{b}$ con el resto a cero. Es factible si $\\mathbf{x}_B\\ge0$ y **degenerada** si alguna componente básica es $0$. Hay como mucho $\\binom{n}{m}$ bases. Si el programa tiene óptimo, se alcanza en un punto extremo, que es lo que justifica el método símplex.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $\\max\\,3x_1+5x_2$ sujeto a $x_1\\le4$, $2x_2\\le12$, $3x_1+2x_2\\le18$ hay 8 soluciones básicas (de las $\\binom53=10$ posibles, dos bases son singulares porque las rectas $x_1=4$ y $x_1=0$ son paralelas) y 5 son factibles: $(0,0)$, $(4,0)$, $(4,3)$, $(2,6)$ y $(0,6)$. El óptimo es $z=36$ en $(2,6)$.`,
  },
]
