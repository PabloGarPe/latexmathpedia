import type { ToolSection } from "../registry.ts"

export const varianceIntervalContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `El **intervalo de confianza de la varianza** acota, con un nivel de confianza $1-\\alpha$, la varianza $\\sigma^2$ de una población **normal** a partir de la cuasivarianza $s^2$ de una muestra de tamaño $n$. Al tomar raíces cuadradas se obtiene el de la **desviación típica** $\\sigma$.

Introduce $s$ (o $s^2$), $n$ y el nivel de confianza: la calculadora da los dos extremos, los valores $\\chi^2$ que los fijan y los pasos.`,
  },
  {
    title: "Fórmulas",
    body: `Como $\\dfrac{(n-1)\\,s^2}{\\sigma^2}\\sim\\chi^2_{n-1}$, el intervalo bilateral es

$$\\left(\\frac{(n-1)\\,s^2}{\\chi^2_{n-1;\\,1-\\alpha/2}},\\ \\frac{(n-1)\\,s^2}{\\chi^2_{n-1;\\,\\alpha/2}}\\right)$$

donde $\\chi^2_{n-1;\\,p}$ deja una probabilidad $p$ a su izquierda. **No es simétrico** respecto a $s^2$ (la $\\chi^2$ no lo es), y el extremo inferior usa el valor *grande* de la $\\chi^2$. El de $\\sigma$ es la raíz cuadrada de cada extremo.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `De una muestra de $n=25$ datos sale $s^2=16$ (es decir, $s=4$). Con confianza del $95\\,\\%$ hay 24 grados de libertad y

$$\\chi^2_{24;\\,0{,}025}=12{,}4012,\\qquad \\chi^2_{24;\\,0{,}975}=39{,}3641$$

$$\\sigma^2\\in\\left(\\frac{24\\cdot 16}{39{,}3641},\\ \\frac{24\\cdot 16}{12{,}4012}\\right)=(9{,}7551,\\ 30{,}9649)$$

Tomando raíces, $\\sigma\\in(3{,}1233,\\ 5{,}5646)$.`,
  },
  {
    title: "Condiciones y cuidado",
    body: `Este intervalo **depende mucho de que la población sea normal**: a diferencia del de la media, no se salva con muestras grandes si hay colas pesadas o asimetría. Usa la **cuasivarianza** (la que divide entre $n-1$), no la varianza de los datos si la calculas con $n$. Para ver las distribuciones implicadas, consulta la [calculadora de la $\\chi^2$](/herramientas/distribucion-chi-cuadrado); para la media de la misma muestra, el [intervalo de confianza de la media](/herramientas/intervalo-confianza-media).`,
  },
]
