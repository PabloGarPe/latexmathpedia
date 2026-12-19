import type { ToolSection } from "../registry.ts"

export const schedulingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Planifica un conjunto de procesos en una sola CPU con **FCFS, SJF, SRTF, prioridades (con y sin expropiación) y Round Robin**. Dibuja el **diagrama de Gantt** y da, por proceso, los tiempos de retorno, de espera y de respuesta, y sus medias.`,
  },
  {
    title: "Fórmulas",
    body: `Con $L_i$ la llegada, $R_i$ la ráfaga y $F_i$ el instante en que termina el proceso $i$:

$$T_{\\text{retorno}}=F_i-L_i,\\qquad T_{\\text{espera}}=F_i-L_i-R_i,\\qquad T_{\\text{respuesta}}=I_i-L_i$$

donde $I_i$ es el primer instante en que usa la CPU. La media es la suma entre el número de procesos.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Procesos $P_1(0,8)$, $P_2(1,4)$, $P_3(2,9)$ y $P_4(3,5)$ (llegada, ráfaga). Con **SRTF** el diagrama es $P_1\\,[0,1]$, $P_2\\,[1,5]$, $P_4\\,[5,10]$, $P_1\\,[10,17]$, $P_3\\,[17,26]$ y la espera media es $\\tfrac{9+0+15+2}{4}=6{,}5$. Con SJF sin expropiación sube a $7{,}75$ y con FCFS a $8{,}75$.`,
  },
  {
    title: "Convenios",
    body: `- Un número de prioridad **menor** es **más prioritario**.
- Los empates se resuelven por orden de llegada y, si también empatan, por el orden de la lista.
- En Round Robin, los procesos que llegan durante el quantum (o justo cuando acaba) entran en la cola **antes** que el proceso expulsado.
- Los cambios de contexto cuentan los cambios entre procesos distintos; no se cuenta el coste de cambiar.
- Los tiempos son enteros: la CPU queda ociosa si no hay ningún proceso listo.`,
  },
]
