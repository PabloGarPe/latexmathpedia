import type { ToolSection } from "../registry.ts"

export const resistiveCircuitsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve un **circuito resistivo lineal** (resistencias y fuentes independientes de tensión o de corriente) escrito como lista de componentes. Con fracciones exactas, sin redondeos, da la **tensión de cada nudo**, la **corriente y la potencia de cada componente**, el **equivalente de Thévenin y de Norton** entre dos nudos (con una carga opcional y la potencia máxima transferible) y la **superposición**, fuente a fuente.

Cada línea es \`nombre nudo1 nudo2 valor\`: \`R1 a b 1k\` es una resistencia; \`V1 a 0 10\` una fuente de tensión con el borne «+» en \`a\`; \`I1 0 a 2m\` una fuente de corriente que **inyecta** 2 mA en el nudo \`a\` (la corriente sale por el segundo nudo). El nudo \`0\` es la tierra y los valores admiten prefijos: \`4k7\`, \`2,2k\`, \`10m\`, \`100n\`.`,
  },
  {
    title: "Fórmulas",
    body: `**Ley de Ohm** $V=R\\cdot I$. **Ley de tensiones de Kirchhoff** (la suma de tensiones de un lazo es cero) y **ley de corrientes** (la suma de corrientes que concurren en un nudo es cero). La herramienta aplica la segunda a cada nudo (análisis nodal): $\\mathbf{G}\\,\\mathbf{v}=\\mathbf{i}$, donde $G_{kk}$ suma las conductancias $1/R$ del nudo $k$ y $G_{kj}=-1/R_{kj}$; cada fuente de tensión añade una incógnita (su corriente) y la ecuación $v_a-v_b=V$.

**Superposición**: la respuesta de una red lineal con varias fuentes es la suma de las respuestas a cada fuente por separado, con las demás apagadas (tensión → cortocircuito, corriente → circuito abierto).

**Thévenin y Norton**: entre dos terminales, la red equivale a una fuente $V_{TH}$ en serie con $R_{TH}$ o a una fuente $I_N$ en paralelo con $R_N$, con $V_{TH}$ la tensión en circuito abierto, $R_{TH}=R_N$ la resistencia vista con las fuentes apagadas e
$$I_N=\\frac{V_{TH}}{R_{TH}}.$$
La carga que recibe la máxima potencia es $R_L=R_{TH}$, con $P_{\\max}=V_{TH}^2/(4R_{TH})$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El circuito de superposición de los apuntes: una fuente $V_{CC}=10$ V en serie con $R_1=1$ kΩ, una fuente de corriente $I_{CC}=2$ mA que inyecta en el nudo $a$ y $R_2=4$ kΩ a tierra. Se pide $V_a$.

- Solo $V_{CC}$ (la fuente de corriente en abierto): $V_{a1}=10\\cdot\\frac{4}{1+4}=8$ V.
- Solo $I_{CC}$ (la de tensión en cortocircuito): $R_1\\parallel R_2=800\\ \\Omega$ y $V_{a2}=2\\text{ mA}\\cdot 800=1{,}6$ V.
- Total: $V_a=8+1{,}6=9{,}6$ V.

Escrito en la herramienta (\`V1 vcc 0 10\`, \`R1 vcc a 1k\`, \`I1 0 a 2m\`, \`R2 a 0 4k\`) sale \`48/5 V\` en el modo de tensiones y las dos contribuciones en el de superposición. Entre $a$ y tierra, Thévenin da $V_{TH}=9{,}6$ V y $R_{TH}=800\\ \\Omega$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar los ejercicios del tema de fundamentos de circuitos: leyes de Kirchhoff, superposición y equivalentes de Thévenin y Norton. La columna «Papel» dice si cada componente absorbe o entrega potencia, y la suma de potencias absorbidas sale cero (teorema de Tellegen), que es una buena comprobación del resultado. Si el circuito no tiene solución única (un nudo sin camino a tierra, un lazo de fuentes de tensión o un nudo con solo fuentes de corriente), la herramienta lo dice en lugar de dar un número.`,
  },
]
