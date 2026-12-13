import type { ToolSection } from "../registry.ts"

export const booleanContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `A partir de una expresión booleana o de una lista de minterminos genera la **tabla de verdad**, las formas canónicas, el **mapa de Karnaugh** y la expresión mínima como suma de productos y como producto de sumas, con términos indiferentes.`,
  },
  {
    title: "Fórmulas",
    body: `$$f=\\sum m(\\dots)=\\prod M(\\dots)$$

Simplificar es cubrir los unos con los menos grupos posibles, cada uno de tamaño $2^k$ y lo más grande posible: un grupo de $2^k$ casillas elimina $k$ variables. La identidad de fondo es $AB+AB'=A$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$f=A'B+AB'+AB$ vale 1 en los minterminos $1,2,3$. En el mapa de dos variables hay dos grupos de dos casillas, $A$ y $B$:

$$f=A+B$$`,
  },
  {
    title: "Cuándo usarla",
    body: `En diseño de circuitos combinacionales, para usar menos puertas. El mapa a mano va bien hasta 4 variables; a partir de 5 se usa el método de Quine-McCluskey, que es el que calcula aquí la solución.`,
  },
]
