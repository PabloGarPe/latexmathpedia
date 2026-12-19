import type { ToolSection } from "../registry.ts"

export const bankerContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Con el algoritmo del banquero de Dijkstra decide si el sistema está en un **estado seguro** (existe un orden en que todos los procesos pueden terminar) y da la **secuencia segura**, cuántas hay en total y, si lo pides, si una **petición de recursos** se puede conceder sin llevar al sistema a un estado inseguro.`,
  },
  {
    title: "Fórmulas",
    body: `Con $M$ el máximo que puede pedir cada proceso y $A$ lo asignado:

$$N = M - A \\quad(\\text{necesidad})$$

**Seguridad.** Se parte de $W=\\text{Disponible}$. Se busca un proceso $i$ no terminado con $N_i\\le W$; si existe, termina y devuelve sus recursos, $W\\leftarrow W+A_i$, y se repite. Si todos terminan, el estado es seguro; si no, los que quedan pueden estar en interbloqueo.

**Petición** $R$ del proceso $i$: se rechaza si $R\\not\\le N_i$; espera si $R\\not\\le \\text{Disponible}$; si no, se simula la concesión ($\\text{Disp}-R$, $A_i+R$) y solo se concede si el estado resultante es seguro.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con 5 procesos y los recursos A, B y C, disponible $(3,3,2)$, el estado es seguro con la secuencia $\\langle P_1,P_3,P_0,P_2,P_4\\rangle$ (hay otras). Si $P_1$ pide $(1,0,2)$ se concede, pero entonces una petición de $P_0$ de $(0,2,0)$ dejaría un estado inseguro y no se concede.`,
  },
  {
    title: "Observaciones",
    body: `- La secuencia que se muestra elige siempre el primer proceso (el de menor número) que cabe; otras secuencias también pueden ser válidas.
- Un estado **inseguro** no es lo mismo que un interbloqueo: solo indica que podría llegar a haberlo.
- El recuento de secuencias seguras se hace sobre subconjuntos de procesos (hasta 12 procesos).`,
  },
]
