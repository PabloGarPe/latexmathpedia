import type { ToolSection } from "../registry.ts"

export const modulationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Modula una secuencia de bits con **QPSK** (la fase de la portadora codifica 2 bits) o **PAM-5** (el nivel de amplitud codifica 2 bits), dibuja la señal y calcula la **velocidad de transmisión** a partir de la velocidad de símbolo, los bits por símbolo y los canales en paralelo.`,
  },
  {
    title: "Fórmulas",
    body: `$$\\text{velocidad}\\ (\\text{bit/s})=\\text{baudios}\\times\\text{bits por símbolo}\\times\\text{canales}$$

Con la tabla de los apuntes: en QPSK, $11\\to45^\\circ$, $01\\to135^\\circ$, $00\\to225^\\circ$ y $10\\to315^\\circ$; en PAM-5, $00\\to-2$, $01\\to-1$, $10\\to+1$ y $11\\to+2$ (el nivel 0 no se usa para datos). El receptor decide por el valor más próximo.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En Gigabit Ethernet (1000BASE-T) se usan 4 pares de hilos, cada uno a 125 Mbaudios con PAM-5 y 2 bits por símbolo:

$$125\\cdot10^6\\times2\\times4=1000\\ \\text{Mbit/s}=1\\ \\text{Gbit/s}$$

La secuencia $0011$ en QPSK son dos símbolos: $00\\to225^\\circ$ y $11\\to45^\\circ$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En la capa física: para pasar de bits a símbolos y de baudios a bits por segundo. Recuerda que **baudio y bit/s no son lo mismo**: solo coinciden si cada símbolo lleva un bit.`,
  },
]
