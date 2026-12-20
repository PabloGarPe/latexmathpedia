import type { ToolSection } from "../registry.ts"

export const sequentialContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dibuja el **cronograma** de un biestable síncrono (D, T, SR o JK) a partir de las entradas de cada ciclo, y simula **dos registros conectados a un bus** mediante buffers triestado, con las señales READ y WRITE de cada ciclo.`,
  },
  {
    title: "Fórmulas",
    body: `Ecuaciones características, con $Q^{+}$ el estado tras el flanco:

$$D:\\ Q^{+}=D\\qquad T:\\ Q^{+}=T\\oplus Q\\qquad SR:\\ Q^{+}=S+\\bar R\\,Q\\ (S\\cdot R=0)\\qquad JK:\\ Q^{+}=J\\bar Q+\\bar K Q$$

En el bus, un registro con READ activo pone su valor (buffer triestado abierto); con WRITE copia el bus en el **flanco de subida**. Si ninguna fuente maneja el bus queda en alta impedancia (z); si dos con valores distintos lo manejan, hay cortocircuito.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En un biestable JK con $J=K=1$ la salida **se invierte** en cada flanco: 0, 1, 0, 1… (divide la frecuencia por dos). Con $J=1,K=0$ pasa a 1 y con $J=0,K=1$ a 0.

Para copiar el registro B en A se activan en el mismo ciclo READ_B (B pone su valor en el bus) y WRITE_A (A lo captura en el flanco). Activar READ_A y READ_B a la vez con valores distintos provoca cortocircuito.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar los cronogramas de los ejercicios de circuitos secuenciales y entender cómo se mueven los datos entre registros sobre un bus, antes de ver la micromáquina de la CPU. Aquí todos los cambios ocurren en el **flanco de subida**; la entrada \`SR\` con $S=R=1$ se marca como indeterminada (X).`,
  },
]
