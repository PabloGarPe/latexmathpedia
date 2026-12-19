import type { ToolSection } from "../registry.ts"

export const filesystemContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Compara cuatro formas de asignar los bloques de un fichero: **contigua, enlazada, enlazada con FAT e indexada con i-nodos** (punteros directos e indirectos simple, doble y triple). Da el **tamaño máximo de un fichero** con i-nodos, los bloques que ocupa un fichero de un tamaño dado y los **accesos a disco** que cuesta leer un byte concreto.`,
  },
  {
    title: "Fórmulas",
    body: `Con bloques de $B$ bytes y punteros de $p$ bytes caben $q=\\lfloor B/p\\rfloor$ punteros por bloque de índice. Un i-nodo con $d$ punteros directos alcanza

$$N_{\\max}=d+q+q^2+q^3\\ \\text{bloques},\\qquad \\text{tamaño máximo}=N_{\\max}\\cdot B,$$

limitado por los bloques que se pueden numerar con $p$ bytes ($2^{8p}$) y por los del disco. Leer el bloque $k$ cuesta **1 acceso** si es directo, **2** si cuelga del indirecto simple, **3** del doble y **4** del triple (con el i-nodo en memoria). En la enlazada hay que seguir la cadena: **$k+1$** accesos; con FAT, 1 acceso al disco y $k$ consultas a la tabla en memoria.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con bloques de 1 KiB, punteros de 4 bytes y 12 directos: $q=256$ y el máximo es $(12+256+256^2+256^3)\\cdot1024=17\\,247\\,252\\,480$ bytes (unos 16 GiB). Con bloques de 4 KiB, $q=1024$ y el máximo supera los 4 TiB.`,
  },
  {
    title: "Convenciones",
    body: `- En la enlazada, cada bloque dedica $p$ bytes al puntero al siguiente: por bloque quedan $B-p$ bytes de datos.
- La FAT tiene una entrada de $p$ bytes por bloque del disco y se supone cargada en memoria.
- Los bloques extra de la indexada son los bloques de índice (indirectos) que necesita el fichero; el i-nodo se supone ya en memoria.
- La asignación contigua no cuenta la fragmentación externa: es el mejor caso.`,
  },
]
