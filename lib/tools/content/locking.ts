import type { ToolSection } from "../registry.ts"

export const lockingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Ejecuta una planificación de transacciones con **bloqueos compartidos (S) y exclusivos (X)** bajo **2PL estricto** y enseña la traza: qué bloqueos se toman, qué operaciones esperan, cuándo se reanudan y si se produce un **interbloqueo**, con el ciclo de espera. Añade la tabla de los **niveles de aislamiento** de SQL.`,
  },
  {
    title: "Reglas",
    body: `Para leer un dato hay que tener un bloqueo S y para escribirlo uno X. Dos S son compatibles; cualquier otra pareja entre transacciones distintas no. En 2PL **estricto** los bloqueos no se sueltan hasta confirmar o abortar, lo que evita las lecturas sucias y deja un resultado equivalente a la ejecución serie en el orden de fin. Una transacción que espera bloquea también sus operaciones siguientes. Si las esperas forman un ciclo hay interbloqueo y el SGBD aborta una víctima. Los niveles READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ y SERIALIZABLE eliminan progresivamente lectura sucia, no repetible y fantasma.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En \`W1(A) W2(B) W1(B) W2(A)\` T1 tiene X(A) y T2 tiene X(B); luego T1 pide B y espera a T2, y T2 pide A y espera a T1: ciclo $T_1\\to T_2\\to T_1$, interbloqueo. En \`W1(A) R2(A) C1 C2\`, R2 espera a que C1 suelte X(A) y se ejecuta después.`,
  },
]
