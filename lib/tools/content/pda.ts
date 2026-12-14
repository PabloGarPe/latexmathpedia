import type { ToolSection } from "../registry.ts"

export const pdaContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Simula un **autómata con pila** (AP), determinista o no, sobre una palabra, y enseña la **configuración** $(q,\\ w,\\ \\gamma)$ —estado, entrada que queda y pila— tras cada transición. Acepta por **estado de aceptación** o por **pila vacía**, a elegir, y dibuja el diagrama de transiciones.

Las transiciones se escriben una por línea como \`estado, entrada, cima -> nuevo estado, apilar\`. Con \`ε\` en la entrada no se lee nada, con \`ε\` en la cima no se consulta la pila y con \`ε\` en lo que se apila no se añade nada. Lo que se apila va con la **cima a la izquierda**: \`AZ\` deja la A arriba de la Z.`,
  },
  {
    title: "Cómo funciona",
    body: `Una transición $\\delta(p,a,X)\\ni(q,\\gamma)$ se aplica a la configuración $(p,\\,aw,\\,X\\beta)$ y da $(q,\\,w,\\,\\gamma\\beta)$. Un AP **no determinista** tiene varias opciones en una configuración, así que la herramienta explora **todos los cómputos por anchura** y se queda con el más corto que acepta. Si no hay ninguno, la palabra se rechaza; si la exploración pasa de 20 000 configuraciones (por ejemplo, un ciclo $\\varepsilon$ que apila sin parar) se corta y lo avisa.

El lenguaje aceptado por estado final y el aceptado por pila vacía son la misma clase de lenguajes, los **libres de contexto**: siempre se puede pasar de un modo al otro.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El lenguaje $\\{a^nb^n\\mid n\\ge 0\\}$ no es regular, pero sí lo reconoce un AP: se apila una A por cada $a$ y se desapila una por cada $b$. Con la palabra \`aabb\` el cómputo es

| Paso | Estado | Entrada | Pila |
| --- | --- | --- | --- |
| 0 | $q_0$ | aabb | Z |
| 1 | $q_0$ | abb | AZ |
| 2 | $q_0$ | bb | AAZ |
| 3 | $q_1$ | b | AZ |
| 4 | $q_1$ | ε | Z |
| 5 | $q_2$ | ε | Z |

y termina en el estado de aceptación $q_2$. Con \`aab\` la pila no se vacía de As y se rechaza; con \`ba\` no hay transición para leer una $b$ con la Z en la cima.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar los ejercicios de autómatas con pila de Autómatas y Computabilidad: lenguajes como $a^nb^n$, los palíndromos o las expresiones con paréntesis bien emparejados. Ver la pila en cada paso es la forma más rápida de encontrar por qué un AP rechaza una palabra que debería aceptar.`,
  },
]
