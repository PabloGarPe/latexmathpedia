import type { ToolSection } from "../registry.ts"

export const acPerformanceContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Cinco cálculos de **rendimiento**: la ley de hierro (tiempo de CPU, CPI medio de una mezcla de instrucciones y MIPS, con la aceleración respecto a otra máquina), la **ley de Amdahl** con una o varias mejoras, las **medias** aritmética, geométrica y armónica de un benchmark, la **aceleración ideal de la segmentación** y el **tiempo medio de acceso** de una jerarquía de memoria.`,
  },
  {
    title: "Fórmulas",
    body: `$$T=\\frac{N\\cdot \\text{CPI}}{f},\\qquad \\text{CPI}=\\sum_i f_i\\,\\text{CPI}_i,\\qquad \\text{MIPS}=\\frac{f}{\\text{CPI}\\cdot 10^6}$$

$$A=\\frac{1}{(1-\\sum F_i)+\\sum F_i/S_i},\\qquad A_{\\max}=\\frac{1}{1-F}$$

Segmentación ideal con $k$ etapas: $n$ instrucciones tardan $k+n-1$ ciclos. Memoria: $t=A_c\\,t_c+(1-A_c)\\,t_{\\text{resto}}$. La media **geométrica** es la correcta para razones de tiempos, la aritmética para tiempos y la armónica para velocidades. Los MIPS no sirven para comparar máquinas con distinto repertorio de instrucciones.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Un programa de $10^9$ instrucciones a 2 GHz con un 50 % de ALU (CPI 1), un 30 % de memoria (CPI 2) y un 20 % de saltos (CPI 5) tiene $\\text{CPI}=0{,}5+0{,}6+1{,}0=2{,}1$, tarda $10^9\\cdot 2{,}1/(2\\cdot10^9)=1{,}05$ s y rinde $2000/2{,}1\\approx 952$ MIPS.

Si mejoramos el 50 % del tiempo multiplicándolo por 2, la aceleración global es $1/(0{,}5+0{,}25)=4/3$, y aunque la parte mejorada fuese infinitamente rápida el límite sería 2.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de rendimiento del tema 1 de Arquitectura de Computadores. Con varias mejoras, escribe una línea por cada una con su fracción **del tiempo original** y su aceleración; las fracciones no pueden sumar más de 1.`,
  },
]
