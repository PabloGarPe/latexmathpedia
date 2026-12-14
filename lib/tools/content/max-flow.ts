import type { ToolSection } from "../registry.ts"

export const maxFlowContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `El **flujo máximo** que se puede enviar de un nodo **origen** a un nodo **destino** por una red dirigida con **capacidades** en los arcos, con el algoritmo de **Ford-Fulkerson**: se buscan **caminos de aumento** en la red residual y se envía por cada uno todo lo que cabe, hasta que no queda ninguno.

Verás, paso a paso, el camino elegido, cuántas unidades se añaden y el flujo de cada arco como *flujo/capacidad*. Puedes buscar el camino **en anchura** (el de menos arcos: es la variante de **Edmonds-Karp**, de coste polinómico garantizado) o **en profundidad**. Al terminar marca el **corte mínimo**: los nodos que aún se alcanzan desde el origen por la red residual (S) y los que no (T), con los arcos saturados de S a T cuya capacidad suma el flujo máximo. Las capacidades tienen que ser enteros no negativos.`,
  },
  {
    title: "Cómo funciona",
    body: `Un **flujo** respeta la capacidad de cada arco, $0\\le f_{uv}\\le c_{uv}$, y la **conservación** en los nodos intermedios: lo que entra es lo que sale. Su valor es lo que sale del origen.

La **red residual** de un flujo tiene, por cada arco $(u,v)$:

- un arco **hacia delante** con capacidad $c_{uv}-f_{uv}$ (lo que todavía cabe);
- un arco **hacia atrás** $(v,u)$ con capacidad $f_{uv}$ (lo que se puede **devolver**, deshaciendo parte del flujo).

Un **camino de aumento** es un camino del origen al destino por arcos residuales con capacidad positiva. Se envía por él su **cuello de botella** (la menor capacidad residual del camino): se suma a los arcos hacia delante y se resta a los de vuelta. Cuando ya no hay ningún camino, el flujo es **máximo**. Con enteros cada aumento sube el valor al menos en 1, así que el algoritmo termina.

La condición de parada da además el **teorema del flujo máximo y el corte mínimo**: el flujo máximo es igual a la capacidad del corte de menor capacidad.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Red con origen $s$, destino $t$ y arcos $s\\to a$ (3), $s\\to b$ (2), $a\\to b$ (1), $a\\to t$ (2) y $b\\to t$ (3). Con búsqueda en anchura:

| Paso | Camino de aumento | Cuello de botella | Flujo total |
| --- | --- | --- | --- |
| 1 | $s\\to a\\to t$ | $\\min(3,2)=2$ | 2 |
| 2 | $s\\to b\\to t$ | $\\min(2,3)=2$ | 4 |
| 3 | $s\\to a\\to b\\to t$ | $\\min(3-2,\\,1,\\,3-2)=1$ | 5 |

Tras el paso 3 los dos arcos que salen de $s$ están saturados ($3$ y $2$), así que no queda ningún camino de aumento y el flujo máximo es $5$, la capacidad total de salida de $s$. El corte mínimo es $S=\\{s\\}$, $T=\\{a,b,t\\}$: sus arcos $s\\to a$ y $s\\to b$ suman $3+2=5$.

Si en algún paso un camino usa un arco **hacia atrás**, significa que se **redirige** parte del flujo ya enviado: la herramienta lo indica con «hacia atrás».`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de **flujos en redes** de Modelos de Optimización de Redes y de Algoritmia: tuberías, tráfico, asignaciones (un emparejamiento máximo es un flujo máximo en una red de capacidades 1) y cualquier problema de «cuánto se puede enviar».

Si sale un valor menor del que esperabas, mira el corte mínimo que marca la herramienta: son los arcos que limitan el flujo, y ampliar cualquiera de ellos es lo que lo aumenta. Para que cada unidad de flujo tenga además un **coste** y se busque la opción más barata, usa el [flujo de coste mínimo](/herramientas/flujo-coste-minimo-klein); para calcular los tiempos de un proyecto con actividades, el [camino crítico](/herramientas/camino-critico-cpm-pert); y para el camino más corto de un nodo a otro, los [caminos mínimos](/herramientas/caminos-minimos-dijkstra-floyd).`,
  },
]
