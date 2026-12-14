import type { ToolSection } from "../registry.ts"

export const graphicalLpContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve **gráficamente** un programa lineal de **dos variables**: dibuja las restricciones, sombrea la **región factible**, calcula sus **vértices** con fracciones exactas, traza la **recta de nivel** de la función objetivo (con la flecha hacia donde mejora) y marca el **óptimo**. Reconoce los casos especiales: **óptimos múltiples**, región **no acotada**, problema **no acotado** y región **vacía** (infactible).

Es el primer método que se ve en Programación Matemática, y sirve para entender qué hace el símplex por dentro: pasar de vértice en vértice de esa región.`,
  },
  {
    title: "Cómo funciona",
    body: `1. **Región factible.** Cada restricción $a_1x_1+a_2x_2\;(\\le,\\ge,=)\;b$ es un semiplano (o una recta) y, con $x_1,x_2\\ge 0$, la región es la intersección de todos ellos: un polígono convexo, acotado o no.
2. **Vértices.** Son las intersecciones de dos rectas de frontera (incluidos los ejes) que cumplen todas las restricciones. La herramienta las calcula resolviendo cada par de rectas con fracciones exactas.
3. **Recta de nivel.** Las rectas $c_1x_1+c_2x_2=k$ son paralelas y el vector $(c_1,c_2)$ marca hacia dónde crece $z$. Se desplaza la recta en el sentido en que mejora (hacia arriba al maximizar, hacia abajo al minimizar) hasta el **último punto de la región que toca**.
4. **Óptimo.** Si la región es acotada, el óptimo está **en un vértice** (el teorema fundamental de la programación lineal); basta comparar $z$ en todos ellos. Si la recta de nivel es paralela a una arista, **todo el segmento** es óptimo.

**Casos especiales.** Si la región es no acotada, el problema puede tener óptimo (al minimizar con costes positivos, por ejemplo) o ser **no acotado**: la recta de nivel se puede desplazar siempre sin dejar de tocarla. Si no hay ningún punto que cumpla todas las restricciones, el problema es **infactible**. El resultado lo confirma el símplex exacto, no el dibujo.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Maximizar $z=3x_1+5x_2$ con $x_1\\le 4$, $2x_2\\le 12$ y $3x_1+2x_2\\le 18$.

La región tiene **cinco vértices**: $(0,0)$, $(4,0)$, $(4,3)$, $(2,6)$ y $(0,6)$. El vértice $(4,3)$ es la intersección de $x_1=4$ con $3x_1+2x_2=18$, y el $(2,6)$, la de $2x_2=12$ con $3x_1+2x_2=18$.

| Vértice | $z=3x_1+5x_2$ |
| --- | --- |
| $(0,0)$ | $0$ |
| $(4,0)$ | $12$ |
| $(4,3)$ | $27$ |
| $(2,6)$ | $36$ |
| $(0,6)$ | $30$ |

El máximo es $z^*=36$ en $(2,6)$. La recta de nivel $3x_1+5x_2=36$ deja toda la región por debajo y la toca solo en ese vértice.

Si el objetivo fuese $2x_1+4x_2$ con $x_1+2x_2\\le 8$ y $x_1\\le 6$, la recta de nivel sería paralela a la arista $x_1+2x_2=8$ y **todos los puntos del segmento** de $(0,4)$ a $(6,1)$ serían óptimos, con $z^*=16$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para dibujar y comprobar los problemas de dos variables de los apuntes, y para ver **por qué** un problema es no acotado o infactible. Con más de dos variables ya no se puede dibujar: usa el [método símplex](/herramientas/metodo-simplex), que recorre esos mismos vértices con tablas, o el [problema dual](/herramientas/problema-dual).

Las restricciones y la función objetivo se escriben como en el resto de herramientas de programación lineal (\`3x1 + 5x2\`, \`x1 + 2x2 <= 8\`), y los datos viajan en el enlace, así que puedes compartir el dibujo.`,
  },
]
