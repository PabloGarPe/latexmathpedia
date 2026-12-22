import type { ToolSection } from "../registry.ts"

export const eventsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `A partir de las probabilidades de dos o tres sucesos y de sus intersecciones, calcula la probabilidad de la **unión** por inclusión–exclusión, las probabilidades **condicionadas**, las regiones del diagrama de Venn y comprueba si los sucesos son **independientes** (dos a dos y en conjunto) o **incompatibles**.`,
  },
  {
    title: "Fórmulas",
    body: `$P(A\\cup B)=P(A)+P(B)-P(A\\cap B)$ y $P(A\\mid B)=P(A\\cap B)/P(B)$. Para tres sucesos, $P(A\\cup B\\cup C)=\\sum P(\\cdot)-\\sum P(\\cdot\\cap\\cdot)+P(A\\cap B\\cap C)$. $A$ y $B$ son **independientes** si $P(A\\cap B)=P(A)P(B)$ (y entonces también lo son $A$ y $\\bar B$, $\\bar A$ y $B$…); tres sucesos son independientes **en conjunto** si cumplen las tres igualdades de pareja **y** $P(A\\cap B\\cap C)=P(A)P(B)P(C)$. Además $\\max(0,P(A)+P(B)-1)\\le P(A\\cap B)\\le\\min(P(A),P(B))$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $P(A)=0{,}5$, $P(B)=0{,}4$ y $P(A\\cap B)=0{,}2$: $P(A\\cup B)=0{,}7$, $P(A\\mid B)=0{,}5=P(A)$, así que son independientes. En el ejemplo clásico de dos monedas con $A$ = «1.ª cara», $B$ = «2.ª cara» y $C$ = «las dos iguales», los tres son independientes dos a dos pero no en conjunto.`,
  },
]
