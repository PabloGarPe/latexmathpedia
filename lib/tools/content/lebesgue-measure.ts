import type { ToolSection } from "../registry.ts"

export const lebesgueMeasureContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Tiene cuatro modos:

- **Medida de un conjunto de $\\mathbb R$**: la medida de Lebesgue exacta de una unión finita de intervalos y puntos, con un abierto que lo recubre y un compacto que cabe dentro, ambos a menos de $\\varepsilon$.
- **Abiertos en intervalos diádicos**: descompone un abierto de $\\mathbb R$ en intervalos diádicos disjuntos.
- **Abiertos en cuadrados diádicos**: lo mismo con un disco, una corona, un triángulo o un rombo del plano.
- **Conjunto de Cantor**: el ternario y los de medida positiva, paso a paso, y si una fracción está en el ternario.`,
  },
  {
    title: "Cómo funciona",
    body: `La medida exterior de $A$ es el ínfimo de las sumas de longitudes de sus recubrimientos numerables por intervalos abiertos. En una unión finita de intervalos disjuntos coincide con la suma de las longitudes, y un punto mide 0.

Los intervalos diádicos de orden $n$ son $\\left[\\frac{j-1}{2^n},\\frac{j}{2^n}\\right)$. Se eligen los de orden 1 cuya clausura cabe en $O$, luego los de orden 2 que no están ya cubiertos, y así sucesivamente. Todo abierto es la unión numerable y disjunta de los elegidos.

En el conjunto de Cantor de parámetro $\\alpha\\in(0,1]$, en el paso $n$ se quita del centro de cada intervalo un abierto de longitud $\\alpha/3^n$. En total se quita
$$\\sum_{n=1}^\\infty 2^{n-1}\\,\\frac{\\alpha}{3^n}=\\alpha,$$
y lo que queda mide $1-\\alpha$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $A=(0,1]\\cup\\{3\\}\\cup[4,\\tfrac{13}2)$:
$$m(A)=1+0+\\tfrac52=\\tfrac72.$$
Con $\\varepsilon=\\tfrac1{10}$, el primer trozo se alarga $\\tfrac1{40}$ por cada lado, el segundo $\\tfrac1{80}$ y el tercero $\\tfrac1{160}$. En total se añade $\\tfrac1{20}+\\tfrac1{40}+\\tfrac1{80}=\\tfrac7{80}<\\varepsilon$.

¿Está $\\tfrac14$ en el ternario de Cantor? En base 3 es $0{,}020202\\ldots$, que no usa la cifra 1. Sí está, aunque no es extremo de ninguno de los intervalos que se quitan.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Análisis III**, al empezar con la medida de Lebesgue. El conjunto de Cantor sirve para deshacer dos confusiones: hay conjuntos **no numerables de medida cero** (el ternario) y hay cerrados **sin ningún intervalo dentro y con medida positiva** (los de $\\alpha<1$). El tamaño en el sentido de la medida, el topológico y el cardinal son tres cosas distintas.`,
  },
]
