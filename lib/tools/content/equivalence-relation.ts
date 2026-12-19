import type { ToolSection } from "../registry.ts"

export const equivalenceRelationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Recibe una **relación binaria** $R$ en un conjunto finito $A$, como lista de pares o como matriz de ceros y unos, y comprueba si es **reflexiva**, **simétrica** y **transitiva** (y también antisimétrica), con el **contraejemplo** de cada propiedad que falla. Si no es una relación de equivalencia, calcula su **clausura de equivalencia** paso a paso. Da las **clases de equivalencia**, el **conjunto cociente** $A/{\\sim}$ y la **partición** que inducen.`,
  },
  {
    title: "Cómo funciona",
    body: `Una relación es de equivalencia si cumple:

- **reflexiva:** $a\\,R\\,a$ para todo $a$;
- **simétrica:** $a\\,R\\,b\\Rightarrow b\\,R\\,a$;
- **transitiva:** $a\\,R\\,b$ y $b\\,R\\,c\\Rightarrow a\\,R\\,c$.

La **clausura de equivalencia** es la menor equivalencia que contiene a $R$: se añaden los pares $(a,a)$, los simétricos $(b,a)$ y la **clausura transitiva** (algoritmo de Warshall). Warshall conserva la simetría, así que basta ese orden. Sus clases son las componentes conexas del grafo de $R$ sin tener en cuenta el sentido de las flechas.

La clase de $a$ es $[a]=\\{b\\in A: a\\sim b\\}$. Dos clases son iguales o disjuntas y su unión es $A$: forman una partición, y toda partición viene de una equivalencia. Por eso hay tantas equivalencias sobre $n$ elementos como particiones, los **números de Bell** $1,2,5,15,52,\\dots$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $A=\\{1,2,3,4,5,6\\}$ y $R=\\{(1,2),(2,3),(4,5)\\}$. No es reflexiva (faltan los $(a,a)$), ni simétrica (falta $(2,1)$) ni transitiva ($1\\,R\\,2$ y $2\\,R\\,3$ pero no $1\\,R\\,3$).

La clausura añade primero los $6$ pares $(a,a)$, después los simétricos $(2,1)$, $(3,2)$ y $(5,4)$, y por último los transitivos $(1,3)$ y $(3,1)$. Las clases son $[1]=\\{1,2,3\\}$, $[4]=\\{4,5\\}$ y $[6]=\\{6\\}$, así que
$$A/{\\sim}=\\bigl\\{\\{1,2,3\\},\\,\\{4,5\\},\\,\\{6\\}\\bigr\\}.$$`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Álgebra** (preliminares de la teoría de anillos: relaciones de equivalencia y conjuntos cociente, por ejemplo $\\mathbb{Z}/n\\mathbb{Z}$ como cociente de $\\mathbb{Z}$) y en **Matemática Discreta**. Sirve para comprobar a mano ejercicios de «demuestra que $R$ es de equivalencia y calcula $A/R$» y para ver por qué falla cada propiedad.`,
  },
]
