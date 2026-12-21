import type { ToolSection } from "../registry.ts"

export const lineTopologyContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Para un subconjunto de $\\mathbb{R}$ formado por intervalos y puntos, calcula su **interior**, su **clausura**, su **frontera**, su **derivado** y sus **puntos aislados** con nueve topologías distintas: la usual, la de Sorgenfrey, la del límite superior, las de semirrectas, la cofinita, la discreta y la indiscreta. Dice si es abierto o cerrado, si es **compacto** y si es **conexo**, y por qué. Los extremos se guardan como fracciones exactas. Al final compara las topologías entre sí.`,
  },
  {
    title: "Cómo funciona",
    body: `Cada topología queda fijada por sus abiertos básicos. Lo que cambia de una a otra es **qué ve un punto a su alrededor**:

- **Usual**, $(a,b)$: ve los dos lados, tan cerca como se quiera.
- **Sorgenfrey**, $[a,b)$: solo ve su derecha. La del **límite superior**, $(a,b]$, solo su izquierda.
- **A derechas**, $[x,\\infty)$: ve toda la semirrecta, y su menor abierto es $[x,\\infty)$. **A izquierdas** es la simétrica.
- **Semirrectas abiertas**, $(r,\\infty)$: ve la semirrecta y un poco más a su izquierda.
- **Cofinita**: los abiertos no vacíos son los que dejan fuera una cantidad finita de puntos.

Entonces $x\\in\\overline{A}$ si todo abierto básico que contiene a $x$ corta a $A$, y $\\operatorname{Int}(A)=\\mathbb{R}\\setminus\\overline{\\mathbb{R}\\setminus A}$.

Para la compacidad, en la usual se usa **Heine-Borel** (cerrado y acotado). En las de semirrectas crecientes, un conjunto no vacío es compacto si y solo si **tiene mínimo**. En la cofinita, todos los conjuntos son compactos.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $A=[0,1)$. Con la topología **usual** no es abierto ni cerrado: su interior es $(0,1)$ y su clausura, $[0,1]$.

Con la de **Sorgenfrey** es un abierto básico. También es cerrado, porque su complementario $(-\\infty,0)\\cup[1,\\infty)$ es abierto: el punto $1$ no está en la clausura porque $[1,2)$ no corta a $A$. Como $A$ tiene más de un punto, no es conexo: lo parten $[0,\\tfrac12)$ y $[\\tfrac12,1)$.

Otro caso: con los abiertos $(r,\\infty)$, los conjuntos $\\{50\\}\\cup(100,\\infty)$ y $\\{75\\}\\cup(100,\\infty)$ son compactos porque tienen mínimo, pero su **intersección** $(100,\\infty)$ no lo es. En un espacio $T_2$ esto no puede pasar.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Topología**, para los ejercicios de interior y clausura en $\\mathbb{R}$ con topologías que no son la usual, donde la intuición engaña. Al pasar a una topología **más fina** el interior crece y la clausura mengua, y cuesta más ser compacto o conexo. Solo admite uniones finitas de intervalos y puntos: conjuntos como $\\mathbb{Q}$, $\\{1/n\\}$ o el de Cantor no se pueden escribir aquí.`,
  },
]
