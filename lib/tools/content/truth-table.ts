import type { ToolSection } from "../registry.ts"

export const truthTableContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Escribes una fórmula de la **lógica proposicional** y la herramienta construye su **tabla de verdad** con una columna por cada subfórmula, dice si es una **tautología**, una **contradicción** o una **contingencia**, y da su **forma normal disyuntiva (FND)** y **conjuntiva (FNC)**, tanto la simplificada por distribución como la canónica que sale de la tabla. Admite hasta 8 variables.

Puedes escribirla con los símbolos de teclado (\`!\`, \`&\`, \`|\`, \`->\`, \`<->\`) o con los botones de ¬, ∧, ∨, →, ↔. La precedencia es la de siempre: $\\lnot$ antes que $\\land$, este antes que $\\lor$, luego $\\to$ y por último $\\leftrightarrow$.`,
  },
  {
    title: "Cómo funciona",
    body: `Con $n$ variables hay $2^n$ valuaciones. Para cada una se evalúa la fórmula de dentro afuera. Según el resultado:

- **Tautología**: vale 1 en todas las filas, por ejemplo $p\\lor\\lnot p$.
- **Contradicción**: vale 0 en todas, por ejemplo $p\\land\\lnot p$.
- **Contingencia**: vale 1 en unas y 0 en otras.

Las formas normales se obtienen de dos maneras. **Por la tabla**: la FND canónica es la disyunción de los **mintérminos** (una conjunción de literales por cada fila con 1) y la FNC canónica es la conjunción de los **maxtérminos** (una disyunción por cada fila con 0). **Por equivalencias**: se eliminan $\\to$ y $\\leftrightarrow$ con $p\\to q\\equiv\\lnot p\\lor q$, se llevan las negaciones a las variables con De Morgan, $\\lnot(p\\land q)\\equiv\\lnot p\\lor\\lnot q$, y se distribuye $\\lor$ sobre $\\land$ (FNC) o $\\land$ sobre $\\lor$ (FND), eliminando lo que sobra por absorción.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $\\varphi=(p\\to q)\\land(q\\to r)\\to(p\\to r)$, el silogismo hipotético. Tiene 3 variables y 8 filas, y vale 1 en las ocho: es una **tautología**. Para probarlo a mano basta buscar una fila que la haga falsa: eso exigiría $p\\to r$ falsa, es decir $p=1$ y $r=0$, y entonces $p\\to q$ y $q\\to r$ no pueden valer 1 a la vez, así que el antecedente falla.

Para $p\\leftrightarrow q$, la FND es $(p\\land q)\\lor(\\lnot p\\land\\lnot q)$ y la FNC es $(\\lnot p\\lor q)\\land(p\\lor\\lnot q)$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar ejercicios de Lógica proposicional, Matemáticas Discretas o Computabilidad: clasificar una fórmula, ver si dos fórmulas son equivalentes (su bicondicional es una tautología) o pasar a forma normal antes de aplicar resolución. Para comprobar un razonamiento completo, con premisas y conclusión, usa la herramienta de consecuencia lógica por resolución.`,
  },
]
