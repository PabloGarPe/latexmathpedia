import type { ToolSection } from "../registry.ts"

export const datapathContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Con los tiempos de cada unidad del camino de datos y la mezcla de instrucciones, calcula el **reloj del monociclo**, del **multiciclo** y de la **segmentación**, el CPI de cada una y el tiempo de ejecución, y muestra las **señales de control** de cada tipo de instrucción.`,
  },
  {
    title: "Fórmulas",
    body: `En el **monociclo** todas las instrucciones duran un ciclo, que debe caber la más lenta: $T_{\\text{ciclo}}=\\max_i\\sum_{u\\in i}t_u$ (suele ser la carga, que atraviesa las cinco unidades). En el **multiciclo** el reloj cabe la etapa más lenta y cada instrucción gasta 3–5 ciclos, de modo que $\\mathrm{CPI}=\\sum f_i\\,c_i$. En la **segmentada** el reloj es la etapa más lenta más el retardo del registro de segmentación y el $\\mathrm{CPI}\\approx1+\\text{detenciones}$; como las etapas no son iguales, la aceleración es menor que el número de etapas. El tiempo es $N\\cdot\\mathrm{CPI}\\cdot T_{\\text{ciclo}}$.

Las **señales de control** (RegDst, ALUSrc, MemtoReg, RegWrite, MemRead, MemWrite, Branch, ALUOp) las genera la unidad de control a partir del código de operación; ALUOp y el campo funct fijan la operación de la ALU.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con memorias de 200 ps, ALU de 200 ps y registros de 100 ps: la carga tarda $200+100+200+200+100=800$ ps (reloj del monociclo), el tipo R $600$ ps, el almacenamiento $700$ ps y el salto $500$ ps. La segmentada tiene reloj de $200$ ps, 4 veces más rápido que el monociclo en el caso ideal (no 5, porque las etapas de 100 ps se alargan a 200).`,
  },
]
