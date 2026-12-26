import type { ToolSection } from "../registry.ts"

export const lrContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Construye el **analizador ascendente LR(0) o SLR(1)** de una gramática libre de contexto: la gramática aumentada, la **colección canónica de elementos** (cada estado con su clausura y sus transiciones), las tablas **ACCIÓN** e **IR_A**, los **conflictos** y la traza de análisis de una palabra con su pila. Dice si la gramática es LR(0) o SLR(1) y, si no, en qué celdas falla.`,
  },
  {
    title: "Cómo se construye",
    body: `Un **elemento** es una producción con un punto, como $E\\to E\\cdot{}+T$, que marca cuánto de ella se ha reconocido. Se parte de $S'\\to\\cdot S$ y:

- la **clausura** añade $A\\to\\cdot\\gamma$ por cada no terminal $A$ que tiene el punto delante;
- $\\operatorname{ir\\_a}(I,X)$ avanza el punto sobre $X$ y cierra el resultado;
- los estados son los conjuntos distintos que van saliendo.

La tabla se rellena así: con un terminal $a$ tras el punto, **desplazar** (dN); con el punto al final de $A\\to\\alpha$, **reducir** (rK). En **LR(0)** se reduce con cualquier terminal; en **SLR(1)** solo con los de $\\operatorname{SIGUIENTES}(A)$, lo que elimina muchos conflictos. $S'\\to S\\cdot$ con el fin de entrada es **aceptar**.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `La gramática de expresiones $E\\to E+T\\mid T$, $T\\to T*F\\mid F$, $F\\to(E)\\mid i$ da **12 estados** y es SLR(1), pero **no** LR(0): en el estado de $E\\to T\\cdot$ y $T\\to T\\cdot{}*F$ hay que decidir entre reducir y desplazar $*$, y solo con SIGUIENTES se ve que reducir exige $+$, $)$ o el fin de la entrada.

La gramática ambigua $E\\to E+E\\mid i$ tiene un **conflicto de desplazamiento/reducción** con $+$ en el estado de $E\\to E+E\\cdot$: ¿se agrupa por la izquierda o por la derecha? Ninguna tabla LR lo resuelve sin una regla de precedencia.`,
  },
  {
    title: "Conflictos y límites",
    body: `- **Desplazamiento/reducción**: una celda con dN y rK. **Reducción/reducción**: dos reducciones distintas.
- Una gramática puede ser LR(1) sin ser SLR(1) (el ejemplo $S\\to L=R\\mid R$, $L\\to *R\\mid i$, $R\\to L$ de Aho): SLR usa un contexto demasiado grueso. Aquí no se calcula LR(1) ni LALR(1).
- En la traza, con conflictos, se **desplaza antes que reducir**; el resultado es orientativo.
- Se limita a 80 estados y 400 pasos de análisis.`,
  },
]
