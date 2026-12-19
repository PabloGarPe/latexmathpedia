import type { ToolSection } from "../registry.ts"

export const normalizationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `A partir de los atributos y las **dependencias funcionales** de una relación calcula el **cierre de atributos**, las **claves candidatas**, un **recubrimiento mínimo** (con sus tres fases), la **forma normal** más alta (2FN, 3FN o BCNF, partiendo de 1FN) con las dependencias que la rompen, y una **descomposición** en 3FN (síntesis) o en BCNF.`,
  },
  {
    title: "Fórmulas y definiciones",
    body: `El cierre $X^{+}$ es el mayor conjunto de atributos que se obtiene aplicando las dependencias a $X$. $X$ es **superclave** si $X^{+}=R$ y **clave candidata** si además es mínima. Una dependencia $X\\to A$ viola:

- **2FN** si $A$ no es primo y $X$ es parte propia de una clave;
- **3FN** si $X$ no es superclave y $A$ no es primo;
- **BCNF** si $X$ no es superclave.

La **síntesis en 3FN** crea una relación por cada lado izquierdo del recubrimiento mínimo (más una con una clave si ninguna la contiene): conserva dependencias y datos. La **descomposición en BCNF** parte la relación por una dependencia que la viola: $R_1=X^{+}$ y $R_2=X\\cup(R\\setminus X^{+})$; no pierde datos, pero puede perder dependencias.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$R(C,S,Z)$ con $CS\\to Z$ y $Z\\to C$. Las claves candidatas son $CS$ y $SZ$, así que $C$, $S$ y $Z$ son primos y está en **3FN**; pero $Z\\to C$ tiene a $Z$ como parte izquierda sin ser superclave, así que **no está en BCNF**. Descomponer en BCNF da $R_1(Z,C)$ y $R_2(S,Z)$, y se pierde $CS\\to Z$.`,
  },
  {
    title: "Notas",
    body: `- Se supone que la relación está en **1FN** (valores atómicos); la herramienta no lo puede comprobar.
- Las dependencias triviales (con el lado derecho dentro del izquierdo) no cuentan como violaciones.
- Hasta 12 atributos y 40 dependencias. Los atributos pueden tener nombres largos separados por espacios, o ser letras pegadas («ABCDE»).`,
  },
]
