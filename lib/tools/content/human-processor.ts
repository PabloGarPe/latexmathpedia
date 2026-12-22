import type { ToolSection } from "../registry.ts"

export const humanProcessorContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Estima con el **Modelo del Procesador Humano** cuánto tarda una persona en reaccionar ante un estímulo, sumando los ciclos de sus tres subsistemas: el **perceptual** (recibe el estímulo), el **cognitivo** (lo procesa y decide) y el **motriz** (ejecuta la acción). También comprueba si un estímulo sigue en la **memoria sensorial** pasado cierto tiempo y si la información cabe en la **memoria a corto plazo**.`,
  },
  {
    title: "Valores del modelo",
    body: `Tiempo de cada ciclo, con el caso medio y el intervalo entre corchetes:

| Procesador | Ciclo medio | Intervalo |
|---|---|---|
| Perceptual | 100 ms | 50 – 200 ms |
| Cognitivo | 70 ms | 25 – 170 ms |
| Motriz | 70 ms | 30 – 100 ms |

Con un ciclo de cada tipo, $\\tau_P+\\tau_C+\\tau_M=240$ ms, que en el mejor caso baja a 105 ms y en el peor sube a 470 ms. La memoria visual se extingue a los 200 ms (de 70 a 1000 ms) y guarda unos 17 caracteres; la auditiva, a los 1500 ms (900 a 3500) y unos 5. La memoria a corto plazo guarda $7\\pm 2$ elementos.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Pulsar un botón cuando se enciende una luz: se percibe la luz (1 ciclo perceptual), se decide pulsar (1 cognitivo) y se mueve el dedo (1 motriz): $100+70+70=240$ ms. Si además hay que comparar la luz con una referencia, se añade un segundo ciclo cognitivo y el tiempo pasa a 310 ms.`,
  },
  {
    title: "Cuándo usarlo",
    body: `Para razonar sobre tiempos de reacción en Comunicación Persona-Máquina y para justificar decisiones de diseño: no sobrecargar la memoria a corto plazo (trocear la información, separadores en los menús) y no depender de que el usuario recuerde algo que desapareció de pantalla. Son tiempos medios de un usuario típico: no modelan usuarios con requisitos de interacción especiales. Las leyes de Fitts, Hick y KLM están en la herramienta de leyes.`,
  },
]
