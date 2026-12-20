import type { ToolSection } from "../registry.ts"

export const memoryMapContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Coloca dispositivos (ROM, RAM, teclado, pantalla…) en el **espacio de direcciones** de un computador y da, para cada uno, su rango, las líneas de dirección que usa y la **función de activación** del chip select a partir de las líneas altas. Avisa de solapes y muestra los huecos sin dispositivo.`,
  },
  {
    title: "Fórmulas",
    body: `Un dispositivo de $2^k$ posiciones usa las $k$ líneas bajas $a_{k-1}\\dots a_0$ como entradas de dirección. Las $n-k$ líneas altas deben valer, en el rango del dispositivo, siempre lo mismo: ese valor es su **patrón de selección**, y la activación es el producto de esas líneas, negadas donde el patrón tiene un 0.

Para que ese patrón exista, la dirección inicial tiene que ser un **múltiplo del tamaño**.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con 16 líneas de dirección, una ROM de 4 Ki (12 líneas) en 0000h ocupa 0000h–0FFFh y se activa con $\\bar a_{15}\\,\\bar a_{14}\\,\\bar a_{13}\\,\\bar a_{12}$. Una RAM de 8 Ki en 4000h ocupa 4000h–5FFFh y se activa con $\\bar a_{15}\\,a_{14}\\,\\bar a_{13}$; usa las 13 líneas bajas.

Todo lo que no cae en ningún dispositivo (1000h–3FFFh, 6000h en adelante…) son huecos: leerlos no activa ningún chip.`,
  },
  {
    title: "Cuándo usarla",
    body: `En el tema de memoria y de entrada/salida: diseñar el mapa de un computador con periféricos mapeados en memoria, como el Computador Teórico (teclado en F000h–F001h y memoria de vídeo en F100h–F17Fh). Si dejas sin escribir la dirección de un dispositivo, se coloca solo, de mayor a menor tamaño y alineado.`,
  },
]
