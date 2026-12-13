import type { ToolSection } from "../registry.ts"

export const integrationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Aproxima una integral definida con las reglas compuestas del **trapecio**, de **Simpson** y del **punto medio**, compara el error al doblar los subintervalos y dibuja el área que calcula cada regla.`,
  },
  {
    title: "Fórmulas",
    body: `Con $h=(b-a)/n$ y $x_i=a+ih$:

$$T_n=\\frac h2\\Big[f(x_0)+2\\sum_{i=1}^{n-1}f(x_i)+f(x_n)\\Big],\\qquad S_n=\\frac h3\\Big[f(x_0)+4\\sum_{\\text{impares}}+2\\sum_{\\text{pares}}+f(x_n)\\Big]$$

El error es $O(h^2)$ en trapecio y punto medio y $O(h^4)$ en Simpson, que necesita $n$ par.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $\\int_0^1 e^{-x^2}\\,dx=0{,}746824\\ldots$ (sin primitiva elemental) con $n=4$:

- Trapecio: $0{,}742984$.
- Punto medio: $0{,}748747$.
- Simpson: $0{,}746855$, con un error de unas $3\\cdot 10^{-5}$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando la primitiva no es elemental o solo conoces valores de la función. Si la función es suave, Simpson gana con mucho; si tiene picos o derivadas no acotadas (como $\\sqrt x$ en 0), el orden teórico no se alcanza.`,
  },
]
