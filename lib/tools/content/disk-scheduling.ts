import type { ToolSection } from "../registry.ts"

export const diskSchedulingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Ordena una cola de peticiones al disco con **FCFS, SSTF, SCAN, C-SCAN, LOOK y C-LOOK**, dibuja el recorrido del brazo y da los **cilindros recorridos**, la medida que se compara entre algoritmos.`,
  },
  {
    title: "Cómo se mueve el brazo",
    body: `- **FCFS**: en el orden en que llegan.
- **SSTF**: siempre la petición más cercana a la posición actual (puede dejar sin atender a las lejanas).
- **SCAN** (ascensor): va en un sentido atendiendo lo que encuentra, **llega hasta el extremo del disco** y vuelve atendiendo lo que queda.
- **C-SCAN**: como SCAN, pero al llegar al extremo **salta al otro extremo** sin atender y sigue en el mismo sentido; los tiempos de espera son más uniformes.
- **LOOK** y **C-LOOK**: como SCAN y C-SCAN, pero el brazo **no pasa de la última petición** en cada sentido.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Disco de 200 cilindros (0–199), cabeza en el 53 y cola $98,183,37,122,14,124,65,67$. FCFS recorre **640** cilindros y SSTF **236**. SCAN hacia abajo recorre $53+183=236$ (baja hasta el 0 y sube hasta el 183) y LOOK hacia abajo **208**. C-SCAN hacia arriba recorre $146+199+37=382$ contando el retorno.`,
  },
  {
    title: "Convenios",
    body: `- El **retorno** de C-SCAN y C-LOOK se cuenta como movimiento (el brazo se desplaza de verdad); el resultado indica también la cifra sin contarlo, porque algunos libros lo omiten.
- SCAN y C-SCAN solo van hasta el extremo si queda alguna petición al otro lado.
- Las peticiones repetidas a un mismo cilindro se atienden de una vez en los algoritmos de barrido; en FCFS y SSTF cuestan 0.`,
  },
]
