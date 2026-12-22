import type { ToolSection } from "../registry.ts"

export const semaphoresContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Toma varios hilos que ejecutan secuencias de operaciones $P$ y $V$ sobre semáforos (un cerrojo o mutex es un semáforo con valor inicial $1$) y **explora todos los intercalados posibles**. Dice si puede haber un **interbloqueo**, da el intercalado más corto que lo provoca, el grafo de espera (espera circular) y cuántos hilos pueden estar a la vez dentro de cada sección crítica.`,
  },
  {
    title: "Semáforos e interbloqueo",
    body: `$P(s)$ espera hasta que $s>0$ y lo decrementa; $V(s)$ lo incrementa. Un interbloqueo exige las cuatro **condiciones de Coffman**: exclusión mutua, retención y espera, no expropiación y **espera circular**. Si dos hilos toman los cerrojos $a$ y $b$ en orden contrario, existe un intercalado donde cada uno retiene uno y espera el otro. Imponer un **orden global** de adquisición rompe la espera circular. Con contadores, un semáforo inicializado a $k$ admite $k$ hilos a la vez; con valor $0$ sirve para avisar de un evento (productor-consumidor).`,
  },
  {
    title: "Ejemplo resuelto",
    body: `\`T1: P(a) P(b) V(b) V(a)\` y \`T2: P(b) P(a) V(a) V(b)\`: si $T_1$ toma $a$ y $T_2$ toma $b$ antes de seguir, ambos esperan para siempre (el intercalado más corto tiene 2 pasos). Con el mismo orden en los dos hilos no hay ningún estado de bloqueo.`,
  },
]
