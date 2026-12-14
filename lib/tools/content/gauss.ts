import type { ToolSection } from "../registry.ts"

export const gaussContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula los **nodos y pesos** de las fórmulas de **Gauss-Legendre, Gauss-Radau y Gauss-Lobatto** con $n$ nodos, las aplica a una función y las compara con **Newton-Cotes** con el mismo número de nodos.`,
  },
  {
    title: "Fórmulas",
    body: `$$\\int_a^bf(x)\\,dx\\approx\\sum_{i}w_if(x_i)$$

- **Gauss-Legendre**: los nodos son las raíces de $P_n$. Grado de precisión $2n-1$, el máximo posible.
- **Radau**: un extremo fijo. Grado $2n-2$.
- **Lobatto**: los dos extremos fijos. Grado $2n-3$.

En las tres los pesos son positivos, así que la **constante de estabilidad** $\\sum|w_i|=b-a$ no crece con $n$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$\\int_{-1}^1e^x\\,dx=2{,}350402$:

- Gauss con 2 nodos ($\\pm1/\\sqrt3$): $2{,}342696$.
- Gauss con 3 nodos: $2{,}350337$.
- Simpson, también con 3 nodos: $2{,}362054$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando puedes evaluar la función donde quieras y es suave: con los mismos puntos es mucho más precisa que Newton-Cotes. Si los nodos vienen dados, como en una tabla de datos, usa las [reglas compuestas](/herramientas/integracion-numerica).`,
  },
]
