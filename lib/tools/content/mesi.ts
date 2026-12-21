import type { ToolSection } from "../registry.ts"

export const mesiContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Simula el **protocolo de coherencia MESI** (invalidación de escritura con espionaje) para un bloque compartido entre 2 y 8 procesadores, cada uno con su L1. Para cada acceso enseña si acierta, la transacción del bus (\`BusRd\`, \`BusRdX\`, \`BusUpgr\`), cómo cambia el estado en cada caché y si algún procesador tiene que **escribir el bloque modificado en memoria**.`,
  },
  {
    title: "Fórmulas",
    body: `Cada línea está en uno de cuatro estados:

- **M** (modificada): es la única copia válida y la memoria está desactualizada.
- **E** (exclusiva): única copia, coherente con la memoria.
- **S** (compartida): hay varias copias, coherentes con la memoria.
- **I** (inválida): no hay copia.

Una lectura con fallo deja el bloque en **E** si nadie más lo tiene y en **S** si lo tiene alguien (y si estaba en M, ese procesador lo escribe antes). Una escritura deja siempre **M** en quien escribe e **I** en los demás.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con dos procesadores y los accesos \`P1L P2L P1E P2L\`:

1. P1 lee: fallo, nadie más lo tiene → P1 en **E**.
2. P2 lee: fallo, hay copia → ambos en **S**.
3. P1 escribe: se invalida la copia de P2 → P1 en **M**, P2 en **I**.
4. P2 lee: fallo; P1 escribe el bloque en memoria y ambos pasan a **S**.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de multiprocesadores con memoria compartida: sigue la secuencia que da el enunciado y mira cuántas transacciones de bus genera. Las lecturas y escrituras que aciertan en M o E no usan el bus, por eso MESI es tan eficiente cuando los datos no se comparten.`,
  },
]
