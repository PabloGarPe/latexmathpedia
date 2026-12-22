import type { ToolSection } from "../registry.ts"

export const chaseContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Decide si una **descomposición** de una relación $R$ en varios esquemas es **sin pérdida de información** con el **test del tableau** (chase), y muestra cada paso.`,
  },
  {
    title: "El algoritmo",
    body: `Se construye un tableau con una fila por esquema $R_i$: en la columna del atributo $A_j$ lleva el símbolo distinguido $a_j$ si $A_j\\in R_i$ y un símbolo $b_{ij}$ si no. Mientras se pueda, para cada dependencia $X\\to Y$ y cada par de filas que coincidan en $X$ se **igualan** sus valores en $Y$ (el símbolo distinguido tiene prioridad). La descomposición es **sin pérdida** si y solo si al terminar alguna fila contiene solo símbolos distinguidos. Para dos esquemas equivale a que $R_1\\cap R_2\\to R_1\\setminus R_2$ o $R_1\\cap R_2\\to R_2\\setminus R_1$.

Sin pérdida significa que la reunión natural de las proyecciones devuelve exactamente $R$; es independiente de que se conserven las dependencias.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$R(A,B,C)$ con $A\\to B$: $\\{AB,AC\\}$ es sin pérdida ($AB\\cap AC=A\\to B$) y $\\{AB,BC\\}$ no ($B$ no determina ni $A$ ni $C$).`,
  },
]
