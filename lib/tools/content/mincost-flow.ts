import type { ToolSection } from "../registry.ts"

export const minCostFlowContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `El **flujo de coste mínimo**: cómo enviar una cantidad dada de flujo de un nodo origen a un nodo destino por una red con **capacidades** y **costes por unidad** en los arcos, gastando lo menos posible. Se resuelve con el algoritmo de **Klein** (cancelación de ciclos): se parte de un flujo cualquiera del valor pedido y se va mejorando enviando flujo por **ciclos de coste negativo** de la red residual.

Cada arista se escribe como \`A-B capacidad coste\`. Si dejas vacío el flujo a enviar, se usa el flujo máximo de la red. Verás el flujo inicial, cada ciclo que se cancela (con cuánto baja el coste) y la comprobación final de optimalidad.`,
  },
  {
    title: "Cómo funciona",
    body: `1. **Flujo inicial.** Se halla un flujo factible del valor $v$ pedido con [caminos de aumento](/herramientas/flujo-maximo-ford-fulkerson), sin mirar los costes (si $v$ supera el flujo máximo, no hay solución).
2. **Red residual con costes.** Cada arco $(u,w)$ con flujo $f$, capacidad $c$ y coste $a$ da un arco hacia delante con capacidad $c-f$ y coste $+a$, y uno hacia atrás con capacidad $f$ y coste $-a$ (devolver flujo ahorra lo que costó).
3. **Cancelar ciclos.** Un ciclo de coste total **negativo** en la red residual permite enviar $\\delta$ unidades por él, con $\\delta$ la menor capacidad residual del ciclo, sin cambiar el valor del flujo: el coste baja en $\\delta\\cdot|\\text{coste del ciclo}|$. Se repite.
4. **Parada.** Cuando la red residual **no tiene ciclos de coste negativo**, el flujo es de coste mínimo (teorema de optimalidad). Los ciclos se buscan con Bellman-Ford.

Con capacidades y costes enteros cada cancelación baja el coste al menos en 1, así que termina.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Red con $s\\to a$ (cap. 2, coste 1), $s\\to b$ (2, 5), $a\\to t$ (2, 1), $b\\to t$ (2, 5) y $a\\to b$ (2, 1). Enviar $2$ unidades de $s$ a $t$.

El flujo inicial por caminos de aumento puede ser $s\\to a\\to t$ (2 unidades, coste $2\\cdot(1+1)=4$), que ya es óptimo. Pero si el primer camino hubiera sido $s\\to b\\to t$ (2 unidades, coste $2\\cdot(5+5)=20$), la red residual tendría el ciclo $s\\to a\\to t\\to b\\to s$, donde $t\\to b$ y $b\\to s$ devuelven flujo con costes $-5$ y $-5$:

$$1+1-5-5=-8\\text{ por unidad}.$$

Caben $\\delta=2$ unidades, así que el coste baja en $16$, de $20$ a $4$, y la red residual ya no tiene ciclos negativos.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de **flujo de coste mínimo** de Modelos de Optimización de Redes: transporte, distribución y asignación (el problema del transporte es un flujo de coste mínimo) con costes por unidad.

Es el problema más general de esta familia: con costes nulos es el [flujo máximo](/herramientas/flujo-maximo-ford-fulkerson); con capacidades infinitas y una unidad de flujo, es un [camino mínimo](/herramientas/caminos-minimos-dijkstra-floyd). Los ciclos negativos se buscan con el [algoritmo de Ford-Moore-Bellman](/herramientas/ford-moore-bellman-ciclos-negativos). Si el modelo tiene más restricciones, plantéalo como programa lineal y resuélvelo con el [método símplex](/herramientas/metodo-simplex).`,
  },
]
