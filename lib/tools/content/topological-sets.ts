import type { ToolSection } from "../registry.ts"

export const topologicalSetsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dado un espacio topológico finito $(X,\\tau)$ y un subconjunto $A$, calcula su **interior**, su **clausura**, su **frontera**, su **derivado** $A'$, sus **puntos aislados** y su **exterior**, y explica punto a punto por qué está cada uno. También dice si $A$ es abierto, cerrado o denso, da la **topología inducida** en $A$ y sus componentes conexas, y lista los **entornos** del punto que elijas.`,
  },
  {
    title: "Cómo funciona",
    body: `Todo se decide mirando los abiertos $U$ que contienen a cada punto $x$:

- $x\\in\\operatorname{Int}(A)$ si **algún** $U$ cumple $U\\subseteq A$;
- $x\\in\\overline{A}$ si **todo** $U$ corta a $A$;
- $x\\in\\operatorname{Fr}(A)$ si todo $U$ corta a $A$ y a $X\\setminus A$;
- $x\\in A'$ si todo $U$ corta a $A$ en un punto **distinto de** $x$;
- $x\\in\\operatorname{Ais}(A)$ si $x\\in A$ y algún $U$ cumple $U\\cap A=\\{x\\}$;
- $x\\in\\operatorname{Ext}(A)$ si algún $U$ cumple $U\\subseteq X\\setminus A$.

En un espacio finito basta con mirar el menor de todos ellos, $U(x)$. Con eso se cumplen siempre
$$\\overline{A}=A\\cup A'=\\operatorname{Int}(A)\\cup\\operatorname{Fr}(A),\\qquad X\\setminus\\overline{A}=\\operatorname{Int}(X\\setminus A).$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $X=\\{a,b,c,d,e\\}$ con $\\tau=\\{\\emptyset,X,\\{a,b,c\\},\\{c,d,e\\},\\{c\\}\\}$ y $A=\\{a,d,e\\}$. Los menores abiertos son
$$U(a)=U(b)=\\{a,b,c\\},\\quad U(c)=\\{c\\},\\quad U(d)=U(e)=\\{c,d,e\\}.$$

Ninguno cabe en $A$, así que $\\operatorname{Int}(A)=\\emptyset$. Todos cortan a $A$ menos $U(c)$, así que $\\overline{A}=\\{a,b,d,e\\}$, que es también la frontera. En el derivado no está $a$, porque $U(a)\\cap A=\\{a\\}$: queda $A'=\\{b,d,e\\}$ y $a$ es un punto aislado.

Con la topología inducida, los abiertos de $A$ son $\\emptyset$, $\\{a\\}$, $\\{d,e\\}$ y $A$. Por tanto $A$ **no es conexo**: lo desconectan $\\{a\\}$ y $\\{d,e\\}$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Topología**, para comprobar los ejercicios de conjuntos destacados y entornos. Hay dos confusiones típicas que se ven bien en la tabla. Una es creer que «no abierto» significa «cerrado»: un conjunto puede ser las dos cosas o ninguna. La otra es confundir $A'$ con la clausura: un punto aislado de $A$ está en $\\overline{A}$ pero no en $A'$. Si trabajas con intervalos, usa la herramienta de topologías de la recta real.`,
  },
]
