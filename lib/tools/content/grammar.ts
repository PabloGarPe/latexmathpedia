import type { ToolSection } from "../registry.ts"

export const grammarContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Simplifica una **gramática independiente del contexto** y la lleva a **forma normal de Chomsky**, enseñando cada paso con la gramática que queda y los conjuntos que se han calculado. Puedes elegir la gramática completa o una sola operación: **limpieza** (símbolos no generadores e inaccesibles), **eliminación de las producciones $\\varepsilon$** o **eliminación de las producciones unitarias**.

La gramática se escribe una línea por no terminal: \`S -> aSb | ε\`. Los **no terminales** son letras mayúsculas, con dígitos o apóstrofes si hace falta (\`A1\`, \`S'\`); todo lo demás son **terminales**. El símbolo inicial es el de la primera línea.`,
  },
  {
    title: "Cómo funciona",
    body: `- **Símbolos no generadores.** $A$ es generador si alguna producción $A\\to\\alpha$ tiene en $\\alpha$ solo terminales y generadores ya conocidos. Se quitan los demás y las producciones donde aparecen.
- **Símbolos inaccesibles.** Se recorre la gramática desde el inicial y se quitan los no terminales que no se alcanzan. El orden importa: primero no generadores y después inaccesibles.
- **Producciones $\\varepsilon$.** Se calculan los **anulables** ($A\\Rightarrow^*\\varepsilon$). Por cada producción se añaden todas las variantes sin alguno de sus anulables, y se quitan las $A\\to\\varepsilon$. Si $\\varepsilon\\in L$ y el inicial aparece a la derecha, se crea un inicial nuevo $S'\\to S\\mid\\varepsilon$.
- **Producciones unitarias.** Se calculan los pares $(A,B)$ con $A\\Rightarrow^*B$ y cada $A$ hereda las producciones no unitarias de su $B$.
- **Forma normal de Chomsky.** Todas las producciones son $A\\to BC$ o $A\\to a$. Tras lo anterior, se sustituye cada terminal de una producción larga por un no terminal $C_a\\to a$ y se parten las producciones de más de dos símbolos con $D_i$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $S\\to ASB\\mid\\varepsilon$, $A\\to aAS\\mid a$, $B\\to SbS\\mid A\\mid bb$ (el ejemplo clásico de Sipser). Los anulables son solo $S$; al quitar las producciones $\\varepsilon$ aparecen, por ejemplo, $S\\to AB$ y $B\\to bS\\mid Sb\\mid b$, y hace falta un inicial nuevo $S'\\to S\\mid\\varepsilon$ porque $S$ está a la derecha. Después se eliminan las unitarias $B\\to A$ y $S'\\to S$, se aíslan los terminales ($C_a\\to a$, $C_b\\to b$) y se parte, por ejemplo, $S\\to ASB$ en $S\\to AD_1$, $D_1\\to SB$. La herramienta hace todo esto y deja cada paso a la vista.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar los ejercicios de gramáticas de Autómatas y Computabilidad: simplificar gramáticas, pasarlas a forma normal de Chomsky antes de aplicar CYK o el lema de bombeo, y ver qué cambia en cada paso. Para decidir si una palabra pertenece al lenguaje, con la tabla CYK y las derivaciones, usa la herramienta de CYK.`,
  },
]
