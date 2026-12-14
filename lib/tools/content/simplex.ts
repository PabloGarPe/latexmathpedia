import type { ToolSection } from "../registry.ts"

export const simplexContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve un **programa lineal** con el **método símplex**, mostrando **todas las tablas** una tras otra: la columna que entra, la fila que sale (con el cociente de cada fila) y el **pivote resaltado**. Admite **maximizar o minimizar**, restricciones $\\le$, $\\ge$ y $=$, y trabaja con **fracciones exactas**, así que no hay redondeos ni sorpresas con los cocientes.

Cuando el problema no tiene una base inicial evidente (hay $\\ge$ o $=$), resuelve con el **método de las dos fases** o con el de **penalización (Big M)**, a tu elección, y te dice qué ha pasado: **óptimo único**, **óptimos múltiples**, problema **no acotado**, **infactible** o **degenerado**.`,
  },
  {
    title: "Cómo escribir el problema",
    body: `La función objetivo se escribe con variables $x_1, x_2,\\dots$ (hasta $x_8$; también valen \`x\`, \`y\`, \`z\`): \`3x1 + 5x2\`. Las restricciones van **una por línea**, con \`<=\`, \`>=\` o \`=\` (o los símbolos ≤ y ≥), y pueden llevar variables en los dos lados: \`x1 + 2x2 >= x3 + 4\`. Los coeficientes pueden ser enteros, decimales o fracciones (\`1/3 x1\`). **Todas las variables son no negativas**, como en el símplex de los apuntes.

La herramienta pasa el problema a **forma estándar**: suma una variable de holgura $s_i$ a cada $\\le$, resta una de exceso $s_i$ a cada $\\ge$ y añade una **variable artificial** $a_i$ a cada $\\ge$ y a cada $=$ (si el término independiente es negativo, antes multiplica la restricción por $-1$).`,
  },
  {
    title: "Cómo funciona el símplex",
    body: `En cada tabla se calcula la fila de **costes reducidos**: $z_j-c_j$ al maximizar y $c_j-z_j$ al minimizar. Con esa convención el criterio es el mismo en los dos casos:

- **Si todos son $\\ge 0$**, la solución es óptima.
- **Si no**, **entra** la variable con el coste reducido más negativo (regla de Dantzig) o, con la **regla de Bland**, la de menor índice con coste negativo.
- **Sale** la variable de la fila con el menor cociente $b_i/a_{ik}$ entre los elementos $a_{ik}>0$ de la columna que entra. Si no hay ninguno, el problema es **no acotado**.
- Se pivota (la fila del pivote se divide entre el pivote y se anula el resto de la columna) y se repite.

**Dos fases.** La fase 1 minimiza $W=\\sum a_i$, la suma de las artificiales. Si el mínimo es $0$ hay solución factible y la fase 2 retoma la función original quitando las columnas artificiales; si es positivo, el problema es **infactible**. **Big M.** Las artificiales entran en la función con coste $+M$ al minimizar o $-M$ al maximizar, con $M$ mayor que cualquier otro número del problema. La herramienta trata $M$ de forma simbólica, con coeficientes del tipo $aM+b$ (manda el término en $M$), así que no hay que elegir un valor concreto.

**Degeneración.** Si hay un empate en el cociente mínimo, la siguiente solución tiene una variable básica a $0$ (es degenerada) y algún pivote puede no mejorar $z$. Con la regla de Dantzig podría **ciclar**; la herramienta detecta una base repetida y te lo avisa. La **regla de Bland** garantiza que no cicla. Un **óptimo múltiple** se detecta porque una variable fuera de la base tiene coste reducido $0$ en el óptimo.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Minimizar $z=2x_1+3x_2$ sujeto a $x_1+x_2\\ge 4$ y $x_1+3x_2\\ge 6$ (con las dos fases).

Se añaden excesos $s_1,s_2$ y artificiales $a_1,a_2$, y la base inicial es $\\{a_1,a_2\\}$. La **fase 1** minimiza $W=a_1+a_2$, que vale $10$ al empezar. Entra $x_2$ (coste reducido $-4$), los cocientes son $4/1$ y $6/3$, así que sale $a_2$ (cociente $2$) y el pivote es $3$. En la segunda tabla entra $x_1$ (coste $-2/3$), sale $a_1$, y la tercera ya tiene $W=0$:

| Base | $x_1$ | $x_2$ | $s_1$ | $s_2$ | $b$ |
| --- | --- | --- | --- | --- | --- |
| $x_1$ | 1 | 0 | $-3/2$ | $1/2$ | 3 |
| $x_2$ | 0 | 1 | $1/2$ | $-1/2$ | 1 |

En la **fase 2** los costes reducidos son $c_j-z_j=(0,\\,0,\\,3/2,\\,1/2)$, todos $\\ge 0$: la solución $x^*=(3,1)$ es óptima y $z^*=2\\cdot3+3\\cdot1=9$. Con **Big M** salen las mismas tablas, con $M$ en la fila de costes (la primera lleva $-2M+2$ y $-4M+3$).

Fíjate en que $3/2$ y $1/2$, los costes reducidos de $s_1$ y $s_2$, son los valores óptimos de las variables del **problema dual**.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para **comprobar a mano** los ejercicios de Programación Matemática: ver qué variable entra y cuál sale, dónde está el pivote y por qué un problema es no acotado o infactible. Si solo tienes dos variables, el [método gráfico](/herramientas/metodo-grafico-programacion-lineal) te enseña la región factible; si quieres el problema asociado con otro punto de vista, usa el [problema dual](/herramientas/problema-dual).

El límite está en el tamaño del ejemplo: hasta 8 variables y 10 restricciones, que es lo que cabe en una tabla legible. Para modelos grandes se usan solucionadores profesionales, pero la lógica es la misma que se ve aquí.`,
  },
]
