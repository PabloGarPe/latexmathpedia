import type { ToolSection } from "../registry.ts"

export const cykContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Decide si una **palabra pertenece al lenguaje** de una gramática independiente del contexto con el **algoritmo CYK** (Cocke–Younger–Kasami), y enseña la **tabla CYK** completa. Si la palabra pertenece, dibuja su **árbol de derivación** y escribe la **derivación por la izquierda** y la **derivación por la derecha**, paso a paso.

La gramática se escribe una línea por no terminal, \`S -> aSb | ab\`, con los no terminales en mayúscula; el símbolo inicial es el de la primera línea. No hace falta que esté en forma normal: la herramienta la convierte para CYK y usa la original para el árbol y las derivaciones.`,
  },
  {
    title: "Cómo funciona",
    body: `CYK necesita la gramática en **forma normal de Chomsky** (producciones $A\\to BC$ o $A\\to a$). Para una palabra $w=w_1\\dots w_n$, la celda $T[i,l]$ contiene los no terminales que derivan el trozo $w_i\\dots w_{i+l-1}$:

- si $l=1$, $T[i,1]=\\{A\\mid A\\to w_i\\}$;
- si $l>1$, $A\\in T[i,l]$ cuando existen un corte $k$ y una producción $A\\to BC$ con $B\\in T[i,k]$ y $C\\in T[i+k,\\,l-k]$.

La palabra pertenece a $L(G)$ si $S\\in T[1,n]$. El coste es $O(n^3\\cdot|G|)$. El **árbol de derivación** se obtiene sobre la gramática original, y de él salen las dos derivaciones: en la **izquierda** se expande siempre el no terminal más a la izquierda de la forma sentencial, y en la **derecha**, el más a la derecha. Las dos corresponden al mismo árbol.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $S\\to aSb\\mid ab$ (el lenguaje $\\{a^nb^n\\mid n\\ge1\\}$) y la palabra $aaabbb$, la forma normal es $S\\to C_aD_1\\mid C_aC_b$, $D_1\\to SC_b$, $C_a\\to a$, $C_b\\to b$. La tabla se rellena así: en la fila de longitud 1 están $C_a$ (tres veces) y $C_b$ (tres veces); en la de longitud 2, $S$ en $ab$ (posición 3); en la de longitud 3, $D_1$ en $aab\\,b$… hasta que en la celda de la palabra entera aparece $S$: **se acepta**. La derivación por la izquierda es $S\\Rightarrow aSb\\Rightarrow aaSbb\\Rightarrow aaabbb$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de pertenencia con CYK de Autómatas y Computabilidad, y para comprobar derivaciones y árboles a mano. Si la palabra no pertenece, mira la tabla: la celda de la palabra entera no tiene el inicial, y las celdas vacías (∅) de la fila de longitud 2 suelen indicar dónde se rompe.`,
  },
]
