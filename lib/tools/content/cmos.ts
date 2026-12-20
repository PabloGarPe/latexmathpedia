import type { ToolSection } from "../registry.ts"

export const cmosContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `A partir de una **función lógica** construye la puerta **CMOS** completa: las redes **PDN** (transistores NMOS, que llevan la salida a tierra) y **PUN** (PMOS, que la llevan a $V_{DD}$), dibujadas, con la lista de transistores, su recuento y una tabla de verdad que comprueba que las dos redes nunca conducen a la vez ni quedan las dos abiertas. Además calcula la **potencia dinámica y estática**, los **retardos** $t_{PHL}$, $t_{PLH}$ y $t_p$, el efecto del **fan-out** y los **márgenes de ruido**, y el fan-out de TTL por corrientes.`,
  },
  {
    title: "Fórmulas",
    body: `**Diseño**: AND → PDN en serie y PUN en paralelo; OR → PDN en paralelo y PUN en serie. La PUN es la red **dual** de la PDN, con las mismas señales de puerta (un NMOS conduce con la puerta a 1; un PMOS, con la puerta a 0). Una puerta de una etapa es siempre inversora, así que $F=\\overline{G}$ con $G$ la función de la PDN; una $F$ no inversora (como un AND) necesita una etapa y un inversor, y una con variables negadas, inversores en la entrada.

**Potencia** (con la actividad $\\alpha$, que en los apuntes vale 1):
$$P_D=\\alpha\\,(C_{pd}+C_L)\\,V_{DD}^2\\,f,\\qquad P_{est}=I_{leak}V_{DD},\\qquad C_L=N\\,C_{in}+C_{cable}.$$
**Retardos**: $t_p=(t_{PHL}+t_{PLH})/2$, medidos al 50 %. La herramienta los estima con $t\\approx\\ln 2\\cdot R\\cdot C$, con $R$ la de los transistores en serie del peor camino. **Márgenes**: $NM_L=V_{IL}-V_{OL}$ y $NM_H=V_{OH}-V_{IH}$. **Fan-out en TTL**: $\\min(I_{OH}/I_{IH},\\,I_{OL}/I_{IL})$; en CMOS lo limita la capacidad, no la corriente.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**NAND de dos entradas**, $F=\\overline{A\\cdot B}$: la PDN es $A\\cdot B$, dos NMOS en serie, y la PUN su dual, dos PMOS en paralelo: 4 transistores. La salida es 0 solo si $A=B=1$. **AOI21**, $F=\\overline{A\\cdot B+C}$: la PDN es $(A\\text{ serie }B)$ en paralelo con $C$ y la PUN $(A\\text{ paralelo }B)$ en serie con $C$: 6 transistores. Un **AND** de dos entradas son 6 (una NAND más un inversor) y un **XOR**, 12 (la puerta de 8 más dos inversores de entrada).

**Potencia**: con $C_{pd}=10$ pF, $C_L=40$ pF, $V_{DD}=5$ V y $f=10$ MHz, $P_D=50\\text{ pF}\\cdot25\\cdot10^7=12{,}5$ mW. Con $V_{DD}=10$ V serían 50 mW: la tensión pesa al cuadrado.

**Márgenes**: con $V_{OL}=0$, $V_{IL}=1{,}5$ V, $V_{IH}=3{,}5$ V y $V_{OH}=5$ V, $NM_L=NM_H=1{,}5$ V, es decir, el $0{,}3\\,V_{DD}$ que citan los apuntes para CMOS.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de familias lógicas CMOS: dibujar la puerta de una función, contar transistores y ver el compromiso entre velocidad, consumo y carga. Si escribes la función con la salida negada, como \`(A·B + C)'\`, se conserva tu factorización; si no, se obtiene la mínima suma de productos de la función negada. Los retardos son una estimación de primer orden sin redimensionar los transistores (una pila de $k$ NMOS en serie es $k$ veces más lenta): sirven para comparar, no para sustituir una simulación del circuito.`,
  },
]
