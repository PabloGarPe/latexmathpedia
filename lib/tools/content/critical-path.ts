import type { ToolSection } from "../registry.ts"

export const criticalPathContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La **duración mínima de un proyecto** y su **camino crítico**, con los métodos **CPM** y **PERT**. Escribes las actividades con su duración y las que tienen que acabar antes, y la herramienta calcula para cada una:

- **ES / EF**: inicio y fin **más tempranos**;
- **LS / LF**: inicio y fin **más tardíos** que no retrasan el proyecto;
- la **holgura** $\\text{LS}-\\text{ES}$, y si es **crítica** (holgura 0).

Con tres tiempos por actividad (optimista, más probable y pesimista) aplica **PERT**: duración esperada y varianza de cada una, desviación típica del proyecto y, si das un plazo, la **probabilidad** de terminar a tiempo. Verás la pasada hacia delante y la pasada hacia atrás paso a paso, y el diagrama de precedencias con el camino crítico marcado.`,
  },
  {
    title: "Cómo funciona",
    body: `Las actividades forman un grafo dirigido sin ciclos (de precedencias). Se recorre dos veces, en orden topológico.

**Pasada hacia delante.** Una actividad no puede empezar hasta que acaben todas sus precedentes:
$$\\text{ES}_j=\\max_{i\\in\\text{prec}(j)}\\text{EF}_i,\\qquad \\text{EF}_j=\\text{ES}_j+d_j.$$
Sin precedentes, $\\text{ES}=0$. La duración del proyecto es el mayor $\\text{EF}$.

**Pasada hacia atrás.** Se parte de la duración $T$ y se retrocede:
$$\\text{LF}_j=\\min_{k\\in\\text{suc}(j)}\\text{LS}_k,\\qquad \\text{LS}_j=\\text{LF}_j-d_j,$$
con $\\text{LF}=T$ si no la necesita ninguna actividad.

**Holgura y camino crítico.** $h_j=\\text{LS}_j-\\text{ES}_j$ es cuánto se puede retrasar $j$ sin alargar el proyecto. Las de $h=0$ son **críticas** y encadenadas forman el camino crítico (puede haber varios): cualquier retraso en ellas retrasa todo el proyecto.

**PERT.** Con tiempos $a\\le m\\le b$, la duración esperada es $d=(a+4m+b)/6$ y la varianza $\\sigma^2=((b-a)/6)^2$. La duración del proyecto se aproxima por una normal con la **suma de varianzas** del camino crítico, y $P(T\\le x)=\\Phi\\bigl((x-T)/\\sigma\\bigr)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Proyecto con $A$ (3, sin precedentes), $B$ (4, tras $A$), $C$ (2, tras $A$), $D$ (5, tras $B$), $E$ (3, tras $C$) y $F$ (2, tras $D$ y $E$).

Pasada hacia delante: $A$: ES 0, EF 3. $B$: 3 y 7. $C$: 3 y 5. $D$: 7 y 12. $E$: 5 y 8. $F$: $\\text{ES}=\\max(12,8)=12$ y $\\text{EF}=14$. **La duración es 14.**

Pasada hacia atrás: $F$: LF 14, LS 12. $D$: LF 12, LS 7. $E$: LF 12, LS 9. $B$: LF 7, LS 3. $C$: LF 9, LS 7. $A$: $\\text{LF}=\\min(3,7)=3$, LS 0.

| Actividad | ES | EF | LS | LF | Holgura |
| --- | --- | --- | --- | --- | --- |
| $A$ | 0 | 3 | 0 | 3 | 0 |
| $B$ | 3 | 7 | 3 | 7 | 0 |
| $C$ | 3 | 5 | 7 | 9 | 4 |
| $D$ | 7 | 12 | 7 | 12 | 0 |
| $E$ | 5 | 8 | 9 | 12 | 4 |
| $F$ | 12 | 14 | 12 | 14 | 0 |

El camino crítico es $A\\to B\\to D\\to F$. $C$ y $E$ pueden retrasarse hasta 4 unidades sin consecuencias.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de **planificación de proyectos** de Modelos de Optimización de Redes y de gestión de proyectos: duración mínima, actividades críticas, holguras y, con PERT, la probabilidad de cumplir un plazo.

Recuerda que el camino crítico es el **más largo** (no el más corto) del grafo de precedencias, y que acortar una actividad no crítica no adelanta el proyecto; sí puede hacerlo acortar una crítica, hasta que otro camino pase a ser crítico. Si las actividades compiten por recursos o hay costes de aceleración, el problema ya es de programación lineal: prueba el [método símplex](/herramientas/metodo-simplex). Para buscar el camino más largo o más corto en una red cualquiera, mira los [caminos mínimos](/herramientas/caminos-minimos-dijkstra-floyd).`,
  },
]
