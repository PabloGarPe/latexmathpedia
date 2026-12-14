import type { ToolSection } from "../registry.ts"

export const graphColoringContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Comprueba si un grafo es **bipartito** (dando los dos lados o un ciclo impar que lo impide) y lo **colorea**: con el **algoritmo voraz** (en el orden de lectura o de mayor a menor grado, de Welsh y Powell), enseñando los colores prohibidos en cada paso, y con el **número cromático exacto** $\\chi(G)$ cuando el grafo es pequeño, con un coloreado que lo alcanza. El dibujo sale coloreado y muestra también las cotas del clique máximo y del grado máximo.`,
  },
  {
    title: "Cómo funciona",
    body: `Un coloreado propio da a cada nodo un color distinto del de sus vecinos. Se cumple

$$\\omega(G)\\le\\chi(G)\\le\\Delta(G)+1,$$

donde $\\omega$ es el tamaño del clique máximo y $\\Delta$ el grado máximo. El voraz da la cota superior $\\Delta+1$, pero depende del orden. El número cromático exacto se busca con **ramificación y poda (DSATUR)**: se colorea primero el nodo con más colores distintos entre sus vecinos y solo se prueban los colores que pueden mejorar la mejor solución, parando si se alcanza $\\omega$. Un grafo es **bipartito** si y solo si $\\chi\\le2$, es decir, si no tiene ciclos de longitud impar; se comprueba con un 2-coloreado por anchura. Un bucle impide cualquier coloreado.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El ciclo de cinco nodos $1\\text{-}2\\text{-}3\\text{-}4\\text{-}5\\text{-}1$ con la cuerda $1\\text{-}3$ no es bipartito (tiene el triángulo $1,2,3$), el clique máximo es $3$ y $\\chi=3$. El grafo de Petersen tiene $\\omega=2$ y $\\Delta+1=4$, y aun así $\\chi=3$: las cotas no siempre coinciden con el valor. Un grafo completo $K_n$ necesita $n$ colores.`,
  },
  {
    title: "Cuándo usarla",
    body: `En los ejercicios de coloreado y de grafos bipartitos de Matemática Discreta, y para ver que el voraz no es óptimo en general: cambia el orden y compara el número de colores. Se usa también para horarios y asignaciones, donde cada color es un turno y cada arista un conflicto.`,
  },
]
