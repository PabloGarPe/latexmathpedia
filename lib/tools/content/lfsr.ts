import type { ToolSection } from "../registry.ts"

export const lfsrContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Simula un **registro de desplazamiento con realimentación**. Con un polinomio conector (LFSR) o con una función booleana cualquiera (NLFSR) y una semilla, da la salida, los estados instante a instante, el **período** y todos los ciclos posibles según la semilla. Comprueba además los **postulados de Golomb** (equilibrio, rachas y autocorrelación) de la salida o de una secuencia que escribas.`,
  },
  {
    title: "Cómo funciona",
    body: `El registro tiene celdas $S_1,\\dots,S_n$. En cada instante sale el bit de $S_n$, los demás avanzan una posición y en $S_1$ entra la realimentación. Con el **polinomio conector** $f(x)=c_nx^n+\\dots+c_1x+1$, la salida cumple

$$x_t=c_1x_{t-1}\\oplus c_2x_{t-2}\\oplus\\dots\\oplus c_nx_{t-n}.$$

- Si $f$ es **reducible**, el período depende de la semilla.
- Si es **irreducible**, todas las semillas no nulas dan el mismo, que divide a $2^n-1$.
- Si es **primitivo**, el período es $2^n-1$ y la salida es una **m-secuencia**.

**Golomb.** G1: los unos y los ceros se diferencian en 1 como mucho. G2: al menos la mitad de las rachas miden 1, un cuarto miden 2, etc., con tantas de unos como de ceros ($\\pm1$). G3: la autocorrelación $C(\\tau)=(\\text{coincidencias}-\\text{diferencias})/T$ es la misma para todo $\\tau\\neq0$. Las m-secuencias cumplen las tres, con $C(\\tau)=-1/T$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con cuatro celdas:

- $x^4+x+1$ es primitivo: la semilla 0001 da \`100011110101100\`, de período 15.
- $x^4+x^3+x^2+x+1$ es irreducible, pero no primitivo: 0001 da \`10001\` y 0111 da \`11101\`, siempre período 5.
- $x^4+x^2+1=(x^2+x+1)^2$ es reducible: 1101 da \`101\` (período 3) y 1000, \`000101\` (período 6).

La primera tiene 8 unos y 7 ceros (G1); 8 rachas, de las que 4 miden 1, 2 miden 2, una mide 3 y otra 4 (G2); y al compararla con ella misma desplazada hay 7 coincidencias y 8 diferencias, luego $C(\\tau)=-1/15$ (G3).

El registro no lineal $(S_1S_2\\lor\\overline{S_3})\\oplus S_4$ con semilla 0111 recorre los 16 estados: da la secuencia de De Bruijn \`1110110010100001\`.`,
  },
]
