import type { ToolSection } from "../registry.ts"

export const turingContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Simula una **máquina de Turing determinista de una cinta**, infinita por los dos lados, y enseña la **configuración tras cada paso**: el estado, el contenido de la cinta y la casilla bajo la cabeza. Dice si la máquina **acepta**, **rechaza** o **no ha parado** en el máximo de pasos que fijes, dibuja el diagrama de estados y la cinta al terminar.

Las transiciones se escriben una por línea: \`estado, leído -> nuevo, escrito, movimiento\`. El movimiento es \`L\` (o \`I\`) para la izquierda, \`R\` (o \`D\`) para la derecha y \`S\` para quedarse. El blanco es \`_\`.`,
  },
  {
    title: "Cómo funciona",
    body: `La función de transición $\\delta(q,a)=(p,b,M)$ dice: en el estado $q$, leyendo $a$, escribe $b$, mueve la cabeza $M\\in\\{L,R,S\\}$ y pasa al estado $p$. La máquina **para** cuando entra en un estado de aceptación (**acepta**) o cuando no hay transición definida para su estado y su símbolo en un estado que no es de aceptación (**rechaza**). Una máquina puede no parar nunca: decidir si lo hará es el **problema de la parada**, indecidible, y por eso la herramienta lleva un límite de pasos (hasta 5 000). Si lo alcanza, no puede decirte si acaba más adelante.

Una misma máquina sirve para **decidir un lenguaje** (acepta o rechaza) o para **calcular una función**: lo que queda escrito en la cinta al parar es el resultado.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `La máquina de ejemplo decide $\\{0^n1^n\\mid n\\ge 0\\}$: marca el primer $0$ sin marcar con $X$, avanza hasta el primer $1$ sin marcar, lo marca con $Y$ y vuelve a la $X$ para repetir. Cuando ya no quedan ceros, comprueba que tampoco quedan unos y acepta.

Con \`0011\` hace 13 pasos y acepta; con \`001\` se queda sin $1$ que marcar y se rechaza; con \`0101\` se rechaza al encontrar un $0$ donde esperaba un $Y$ o un blanco. Otra máquina típica es el **incremento binario**: va hasta el final del número, vuelve cambiando los \`1\` por \`0\` mientras haya acarreo, y escribe un \`1\` donde para.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar a mano los ejercicios de máquinas de Turing de Computabilidad y Autómatas: diseñar una máquina para un lenguaje o una función, y ver en qué paso se equivoca. Si tu máquina se queda en un bucle, el límite de pasos lo detecta y la tabla muestra a qué estados vuelve una y otra vez.`,
  },
]
