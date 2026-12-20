import type { ToolSection } from "../registry.ts"

export const diodeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Tres cálculos con diodos. **Punto de trabajo**: un diodo con una fuente y una resistencia en serie, resuelto con los tres modelos de los apuntes —ideal, **tensión constante** $V_\\gamma$ (con una resistencia $R_B$ opcional, la «tercera aproximación») y la **ecuación de Shockley** (con Newton, mostrando las iteraciones)— y la recta de carga sobre la curva del diodo. **Regulador Zener**: las corrientes en los extremos de la tensión de entrada y de la carga, y el margen de $R_S$ en que regula. **LED**: la resistencia limitadora y su valor normalizado (E12 y E24).`,
  },
  {
    title: "Fórmulas",
    body: `**Ecuación de Shockley**
$$I_D=I_S\\left(e^{V_D/(n\\,V_T)}-1\\right),\\qquad V_T=\\frac{kT}{q}\\approx 25{,}9\\text{ mV a }300\\text{ K}.$$
Aquí $T$ es la temperatura de la unión en kelvin y $n$ el coeficiente de emisión (entre 1 y 2; los apuntes citan 2 para el Si). **Recta de carga** del circuito serie: $V_D=V_S-R\\,I_D$; el punto de trabajo es su corte con la curva.

Con el modelo de tensión constante, en directa $I_D=(V_S-V_\\gamma)/(R+R_B)$ y el diodo está cortado si $V_S<V_\\gamma$.

**Zener** (modelo de fuente $V_Z$ cuando $I_Z>0$, abierto entre $-V_Z$ y 0): 
$$I_Z=\\frac{V_{in}-V_Z}{R_S}-\\frac{V_Z}{R_L},\\quad R_S\\le\\frac{V_{in,\\min}-V_Z}{I_{Z,\\min}+V_Z/R_{L,\\min}},\\quad R_S\\ge\\frac{V_{in,\\max}-V_Z}{I_{Z,\\max}+V_Z/R_{L,\\max}}$$
con $I_{Z,\\max}=P_{Z,\\max}/V_Z$. **LED**: $R=(V_{fuente}-V_{LED})/I_{LED}$ con $I_{LED}=20$ mA nominales.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El ejemplo de la tabla de modelos de los apuntes: $V_S=10$ V, $R_L=100\\ \\Omega$ y un diodo de silicio.

- Ideal: $V_{out}=10$ V.
- Tensión constante ($V_\\gamma=0{,}7$ V): $I=9{,}3/100=93$ mA y $V_{out}=9{,}3$ V.
- Con $R_B=0{,}23\\ \\Omega$: $I=9{,}3/100{,}23=92{,}8$ mA y $V_{out}=9{,}28$ V.

Con el modelo exponencial ($I_S=1$ pA, $n=1$, 300 K) a 5 V y 1 kΩ, Newton converge en pocos pasos a $V_D=0{,}574$ V e $I_D=4{,}43$ mA.

Un LED rojo de 2 V a 20 mA alimentado a 5 V necesita $(5-2)/0{,}02=150\\ \\Omega$ (justo un valor de la serie E12).`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios del tema de semiconductores: elegir qué modelo basta (el ideal para razonar, el de $0{,}7$ V para el análisis habitual, el exponencial cuando importa la corriente pequeña), dimensionar un regulador Zener o la resistencia de un LED. En el Zener, si ningún valor de $R_S$ sirve, la tabla de las cuatro esquinas enseña qué falla: con la entrada mínima y la carga más exigente el Zener deja de regular, y con la máxima y sin carga se pasa de potencia.`,
  },
]
