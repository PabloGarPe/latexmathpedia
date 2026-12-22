import type { ToolSection } from "../registry.ts"

export const greedyContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Aplica el **criterio voraz** a cuatro problemas clásicos y enseña cada decisión: selección de actividades, mochila fraccionaria, códigos de Huffman y cambio de monedas (comparado con el óptimo de la programación dinámica).`,
  },
  {
    title: "Cuándo un voraz es óptimo",
    body: `Un algoritmo voraz elige en cada paso lo mejor localmente y no se arrepiente. Solo es correcto si el problema tiene la **propiedad de elección voraz** y subestructura óptima. Funciona en la selección de actividades (ordenar por hora de fin), en la mochila fraccionaria (por valor/peso) y en Huffman (fusionar las dos frecuencias menores); **no** en la mochila 0/1 ni en el cambio con monedas arbitrarias: con $\\{1,3,4\\}$ y $6$ el voraz da $4+1+1$ y lo óptimo es $3+3$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Mochila fraccionaria de capacidad $50$ con $(10,60)$, $(20,100)$ y $(30,120)$: razones $6,5,4$; se llevan los dos primeros enteros y $20/30$ del tercero: $60+100+80=240$.`,
  },
]
