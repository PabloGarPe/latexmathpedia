import type { ToolSection } from "../registry.ts"

export const transactionsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Recibe una **planificación** de transacciones (\`R1(A) W2(A) C1…\`) y dibuja su **grafo de precedencia**. Dice si es **serializable por conflictos** (y a qué orden serial equivale), detecta las **anomalías** de lectura sucia, lectura no repetible y actualización perdida, y clasifica la planificación según su **recuperabilidad**.`,
  },
  {
    title: "Definiciones",
    body: `Dos operaciones están en **conflicto** si son de transacciones distintas, tocan el mismo dato y al menos una escribe. El grafo tiene un nodo por transacción y una arista $T_i\\to T_j$ si una operación de $T_i$ va antes y en conflicto con una de $T_j$. La planificación es **serializable por conflictos** si y solo si el grafo **no tiene ciclos**; cualquier ordenación topológica es un orden serial equivalente.

- **Lectura sucia**: $T_j$ lee un dato que $T_i$ escribió y no había terminado.
- **Lectura no repetible**: $T_i$ lee dos veces el mismo dato y $T_j$ lo modifica entre medias.
- **Actualización perdida**: $T_i$ lee, $T_j$ escribe y $T_i$ escribe después sobre lo que leyó.
- **Recuperable**: si $T_j$ lee de $T_i$, $T_i$ hace commit antes que $T_j$. **Evita abortos en cascada** si solo se leen datos confirmados. **Estricta** si nadie lee ni escribe un dato hasta que su último escritor termina.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `\`R1(A) W2(A) W1(A)\`: $R_1(A)$ va antes que $W_2(A)$ (arista $T_1\\to T_2$) y $W_2(A)$ antes que $W_1(A)$ (arista $T_2\\to T_1$). Hay un ciclo, así que **no es serializable**, y además es una **actualización perdida**. En cambio \`R1(A) W1(A) R2(A) W2(A)\` solo da $T_1\\to T_2$ y equivale a ejecutar $T_1$ y luego $T_2$.`,
  },
  {
    title: "Notas",
    body: `- Las transacciones **abortadas** no entran en el grafo: se considera que su efecto se deshace.
- Sin commits ni aborts no se puede decidir la recuperabilidad.
- Hasta 8 transacciones y 80 operaciones; los datos pueden llamarse A, B, x1…`,
  },
]
