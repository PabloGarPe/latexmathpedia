import type { ToolSection } from "../registry.ts"

export const opampContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Analiza las configuraciones básicas del **amplificador operacional**: inversor, no inversor, seguidor, sumador inversor, diferencial, integrador, comparador y disparador de Schmitt (inversor y no inversor). Da la salida **ideal** y la **real** (con saturación y con la ganancia de lazo abierto finita), la tensión de las entradas por el cortocircuito virtual, el **ancho de banda** con el producto ganancia–ancho de banda, la característica de transferencia y el diagrama de Bode, y para el Schmitt los **umbrales** y la histéresis.`,
  },
  {
    title: "Fórmulas",
    body: `Con realimentación negativa, $v_+=v_-$ (cortocircuito virtual) y no entra corriente en las entradas:
$$\\text{inversor: }v_o=-\\frac{R_f}{R_1}v_{in},\\qquad \\text{no inversor: }v_o=\\Bigl(1+\\frac{R_f}{R_1}\\Bigr)v_{in},\\qquad \\text{seguidor: }v_o=v_{in}$$
$$\\text{sumador: }v_o=-\\sum_i\\frac{R_f}{R_i}v_i,\\qquad \\text{diferencial: }v_o=\\frac{R_4}{R_2+R_4}\\Bigl(1+\\frac{R_3}{R_1}\\Bigr)v_+-\\frac{R_3}{R_1}v_-$$
(con $R_3/R_1=R_4/R_2$ queda $v_o=\\frac{R_3}{R_1}(v_+-v_-)$). **Integrador**: $v_o(t)=-\\frac{1}{RC}\\int_0^t v_{in}\\,d\\tau+v_o(0)$.

La salida no pasa de los **niveles de saturación**, a unos 2 V de la alimentación en el 741. Con ganancia de lazo abierto $A$ finita, la ganancia real es la ideal dividida entre $1+NG/A$, donde $NG=1/\\beta$ es la **ganancia de ruido** ($1+R_f/R_1$ en el inversor, el no inversor y el sumador). El producto ganancia–ancho de banda es constante: $f_c=\\text{GBW}/NG$.

**Schmitt** inversor: umbrales $V_{ref}+\\frac{R_1}{R_1+R_2}(\\pm V_{sat}-V_{ref})$; no inversor: $V_{ref}-\\frac{R_1}{R_2}(\\mp V_{sat}-V_{ref})$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Un **inversor** con $R_1=1$ kΩ y $R_f=10$ kΩ y $v_{in}=0{,}5$ V da $v_o=-5$ V; con una entrada de 2 V saldrían $-20$ V, pero con ±15 V de alimentación y 2 V de caída el amplificador satura en $-13$ V. Su ancho de banda con un GBW de 1 MHz es $10^6/11=90{,}9$ kHz y no $100$ kHz: cuenta la ganancia de ruido $NG=11$, no la de la señal ($-10$). Con $A_0=200\\,000$ (106 dB) el error por ganancia finita es de $-0{,}0055\\ \\%$.

Un **Schmitt inversor** con $R_1=1$ kΩ, $R_2=9$ kΩ y saturación de ±13 V conmuta en $\\pm1{,}3$ V: una entrada con ruido de ±0,5 V alrededor de cero no cambia la salida, mientras que un comparador simple conmutaría cada vez que el ruido cruzase cero.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de amplificadores operacionales: calcular la salida y la ganancia de cada configuración, comprobar si satura, estimar el ancho de banda de un diseño y los umbrales de un Schmitt. En el integrador, la resistencia opcional en paralelo con $C$ (la que recomiendan los apuntes contra las corrientes de polarización) cambia la rampa por una exponencial que tiende a $-\\frac{R_f}{R}v_{in}$ y evita que la salida acabe saturada.`,
  },
]
