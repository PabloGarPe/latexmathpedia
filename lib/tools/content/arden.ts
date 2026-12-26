import type { ToolSection } from "../registry.ts"

export const ardenContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Obtiene la **expresión regular** del lenguaje de un autómata finito resolviendo su **sistema de ecuaciones** con la **regla de Arden**. Muestra el sistema de partida, una ecuación por estado, y cómo se va despejando cada incógnita hasta que solo queda la del estado inicial.`,
  },
  {
    title: "Cómo funciona",
    body: `A cada estado $q$ se le asocia una incógnita $X_q$: el lenguaje de las palabras que llevan de $q$ a un estado de aceptación. Si desde $q$ hay una transición con $a$ hacia $p$, la ecuación de $q$ tiene el sumando $a\\,X_p$, y si $q$ es de aceptación se añade $\\varepsilon$:

$$X_q=\\sum_{q\\xrightarrow{a}p}a\\,X_p\\;+\\;[\\varepsilon\\text{ si }q\\text{ es final}]$$

**Regla de Arden.** Si $X=RX+S$ y $\\varepsilon\\notin R$, la solución es $X=R^{*}S$. Se despeja un estado, se sustituye en las demás ecuaciones y se repite. La ecuación del estado inicial, ya sin otras incógnitas, es el lenguaje del autómata. Las transiciones $\\varepsilon$ aportan un sumando $X_p$ sin símbolo delante.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `AFD de las palabras con un **número par de aes** sobre $\\{a,b\\}$, con estados $e$ (inicial y final) y $o$:

$$X_e=aX_o+bX_e+\\varepsilon,\\qquad X_o=aX_e+bX_o.$$

De la segunda, por Arden con $R=b$: $X_o=b^{*}aX_e$. Sustituyendo en la primera, $X_e=ab^{*}aX_e+bX_e+\\varepsilon=(b+ab^{*}a)X_e+\\varepsilon$, y otra vez Arden da

$$X_e=(b+ab^{*}a)^{*}.$$`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de «autómata a expresión regular» en los que los apuntes piden el método de las **ecuaciones** y no la eliminación de estados. Los dos métodos dan lenguajes iguales, pero expresiones que pueden verse distintas. El método de ecuaciones se hace a mano con comodidad en autómatas de hasta cuatro o cinco estados; la herramienta resuelve más, aunque la expresión crece rápido.`,
  },
]
