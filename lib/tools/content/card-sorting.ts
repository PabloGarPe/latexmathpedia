import type { ToolSection } from "../registry.ts"

export const cardSortingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Analiza un **card sorting abierto**: cada participante agrupa las tarjetas (los conceptos del producto) como le parece lógico y les pone nombre. La herramienta calcula, para cada pareja de tarjetas, el porcentaje de participantes que las pusieron juntas (la **matriz de similitud**) y las agrupa con un **agrupamiento jerárquico de enlace medio** para proponer la estructura de categorías de la aplicación.`,
  },
  {
    title: "Cómo se usa",
    body: `Escribe un grupo por línea con la forma \`Nombre del grupo: tarjeta, tarjeta\` y separa a los participantes con una línea \`---\`. Una tarjeta no puede estar en dos grupos de un mismo participante. El **umbral de acuerdo** decide hasta dónde se unen los grupos: con el 50 %, se juntan los que de media coinciden en la mitad de los participantes o más; con un umbral alto salen muchos grupos pequeños y muy firmes, y con uno bajo, pocos y grandes.`,
  },
  {
    title: "Cómo funciona",
    body: `La similitud entre las tarjetas $i$ y $j$ es $s_{ij}=\\dfrac{\\text{participantes que las juntan}}{\\text{participantes}}$. En cada paso se unen los dos grupos $A$ y $B$ con mayor similitud media $\\dfrac{1}{|A||B|}\\sum_{i\\in A,\\,j\\in B}s_{ij}$ (UPGMA), hasta quedar uno solo; la tabla de uniones es el dendrograma. Los grupos propuestos son los que resultan de aplicar solo las uniones cuya similitud llega al umbral.`,
  },
  {
    title: "Interpretación",
    body: `Sirve para decidir cuántas categorías tiene el menú, qué tarjetas van juntas y cómo etiquetarlas (mira los nombres que usaron los participantes). Las tarjetas con baja similitud con todas las demás son candidatas a una categoría propia o a revisar su nombre. Con pocos participantes los porcentajes son poco fiables: se suelen recomendar 15 o más.`,
  },
]
