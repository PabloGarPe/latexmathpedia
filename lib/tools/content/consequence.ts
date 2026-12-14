import type { ToolSection } from "../registry.ts"

export const consequenceContent: ToolSection[] = [
  {
    title: "Qué comprueba",
    body: `Dado un conjunto de **premisas** $\\Gamma=\\{\\gamma_1,\\dots,\\gamma_n\\}$ y una **conclusión** $\\varphi$, la herramienta decide si $\\Gamma\\models\\varphi$, es decir, si toda valuación que hace verdaderas todas las premisas hace verdadera también la conclusión. Lo hace de dos maneras: por **tablas de verdad** y por **resolución**, y enseña las dos para que puedas contrastar tu ejercicio.

Cada premisa va en una línea, con la misma sintaxis que la herramienta de tablas de verdad: \`!\`, \`&\`, \`|\`, \`->\`, \`<->\` o los símbolos ¬, ∧, ∨, →, ↔.`,
  },
  {
    title: "Cómo funciona",
    body: `**Por tablas.** Se construye la tabla de todas las variables y se miran las filas donde valen 1 todas las premisas (los *modelos* de $\\Gamma$). Si en todas ellas $\\varphi$ vale 1, hay consecuencia; si hay alguna fila con las premisas a 1 y $\\varphi$ a 0, esa fila es un **contraejemplo**.

**Por resolución.** Se usa que $\\Gamma\\models\\varphi$ si y solo si $\\Gamma\\cup\\{\\lnot\\varphi\\}$ es **insatisfacible**. Se pasa cada fórmula a **forma clausal** (FNC, una cláusula por cada conjunto de literales unidos por $\\lor$) y se aplica la regla de resolución:

$$\\frac{C_1\\cup\\{p\\}\\qquad C_2\\cup\\{\\lnot p\\}}{C_1\\cup C_2}$$

Si se llega a la **cláusula vacía** $\\square$, hay refutación y la consecuencia es cierta. Si se agotan los resolventes sin llegar a $\\square$, el conjunto es satisfacible y $\\varphi$ no se sigue. La resolución es completa para refutación: en lógica proposicional siempre termina, porque hay un número finito de cláusulas posibles. Los resolventes tautológicos (con $p$ y $\\lnot p$) y los que ya contiene otra cláusula más corta se descartan.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $\\Gamma=\\{p\\to q,\\ q\\to r,\\ p\\}$ y $\\varphi=r$ (modus ponens encadenado). Forma clausal de $\\Gamma\\cup\\{\\lnot r\\}$:

1. $\\{\\lnot p, q\\}$ (de $p\\to q$)
2. $\\{\\lnot q, r\\}$ (de $q\\to r$)
3. $\\{p\\}$
4. $\\{\\lnot r\\}$ (negación de la conclusión)

Resolviendo: de 1 y 3 sale $\\{q\\}$; de ese y 2, $\\{r\\}$; de ese y 4, $\\square$. Hay refutación, luego $\\Gamma\\models r$. En cambio, con $\\Gamma=\\{p\\to q,\\ q\\}$ y $\\varphi=p$ (afirmar el consecuente) no se llega nunca a $\\square$, y la tabla da el contraejemplo $p=0$, $q=1$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para verificar razonamientos de Lógica en Computabilidad y Matemáticas Discretas: modus ponens y tollens, silogismos, demostraciones por reducción al absurdo o ejercicios de «¿es válido este argumento?». Las tablas valen con pocas variables; con muchas, la resolución es mucho más corta que $2^n$ filas, y su lista de pasos es justo lo que se pide en un examen.`,
  },
]
