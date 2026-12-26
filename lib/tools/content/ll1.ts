import type { ToolSection } from "../registry.ts"

export const ll1Content: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dada una gramática libre de contexto, calcula los conjuntos **PRIMEROS** y **SIGUIENTES**, el conjunto de **predicción** de cada producción y la **tabla del analizador predictivo LL(1)**. Dice si la gramática es LL(1), marca los **conflictos** y la **recursión por la izquierda**, y analiza una palabra paso a paso con la pila.`,
  },
  {
    title: "Cómo funciona",
    body: `Los PRIMEROS de una cadena $\\alpha$ son los terminales con los que puede empezar una cadena derivada de ella, más $\\varepsilon$ si $\\alpha\\Rightarrow^{*}\\varepsilon$. Los SIGUIENTES de un no terminal $A$ son los terminales que pueden aparecer justo detrás de $A$ en alguna forma sentencial; se añade el símbolo de fin de entrada al inicial. Se calculan por punto fijo con estas reglas:

- Si $A\\to\\alpha B\\beta$, entonces $\\mathrm{PRIM}(\\beta)\\setminus\\{\\varepsilon\\}\\subseteq\\mathrm{SIG}(B)$.
- Si además $\\beta\\Rightarrow^{*}\\varepsilon$ (o $\\beta$ es vacío), entonces $\\mathrm{SIG}(A)\\subseteq\\mathrm{SIG}(B)$.

La producción $A\\to\\alpha$ va en la celda $(A,a)$ para cada $a\\in\\mathrm{PRIM}(\\alpha)$, y también para cada $a\\in\\mathrm{SIG}(A)$ si $\\alpha$ es anulable. La gramática es **LL(1)** cuando ninguna celda recibe dos producciones, lo que equivale a que no tenga recursión por la izquierda, que las alternativas de cada no terminal tengan PRIMEROS disjuntos y que, si una es anulable, los PRIMEROS de las demás no corten con los SIGUIENTES.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Gramática de expresiones sin recursión por la izquierda: $E\\to TE'$, $E'\\to +TE'\\mid\\varepsilon$, $T\\to FT'$, $T'\\to *FT'\\mid\\varepsilon$, $F\\to(E)\\mid i$.

PRIMEROS: $E,T,F$ valen $\\{(,\\,i\\}$; $E'$ vale $\\{+,\\varepsilon\\}$ y $T'$, $\\{*,\\varepsilon\\}$. SIGUIENTES: $E$ y $E'$ valen $\\{),\\mathdollar \\}$; $T$ y $T'$, $\\{),+,\\mathdollar \\}$; $F$, $\\{),*,+,\\mathdollar \\}$.

Como $E'\\to\\varepsilon$ es anulable, va en las celdas $(E',))$ y $(E',\\mathdollar )$, y no hay ninguna celda con dos producciones: es LL(1). Con la entrada \`i+i*i\` el analizador expande $E\\to TE'$ y termina aceptando.`,
  },
  {
    title: "Por qué falla una gramática",
    body: `- **Recursión por la izquierda** ($E\\to E+T$): el analizador entraría en un bucle. Se elimina con $E\\to TE'$, $E'\\to+TE'\\mid\\varepsilon$.
- **Prefijo común** ($S\\to aB\\mid aC$): dos producciones empiezan igual y chocan en $(S,a)$. Se **factoriza por la izquierda**: $S\\to aS'$, $S'\\to B\\mid C$.
- **Ambigüedad** (el «else» ambiguo): una producción anulable y otra comparten un terminal, como $e$ en $A\\to eS\\mid\\varepsilon$. Ninguna transformación mecánica la arregla sin cambiar la regla de emparejamiento.

Una gramática puede no ser LL(1) y aun así generar un lenguaje que sí lo es: se reescribe.`,
  },
]
