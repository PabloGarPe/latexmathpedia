import type { ToolSection } from "../registry.ts"

export const dfaToRegexContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Obtiene una **expresión regular** del lenguaje que reconoce un autómata finito (AFD, AFND o AFND-$\\varepsilon$) por **eliminación de estados**, y enseña cada paso: las aristas con su expresión después de quitar cada estado. La unión se escribe con \`+\`, como en los apuntes.`,
  },
  {
    title: "Cómo funciona",
    body: `Se parte de un autómata cuyas aristas llevan expresiones regulares, no solo símbolos. Se añaden un estado inicial nuevo, con $\\varepsilon$ al inicial original, y un final nuevo, con $\\varepsilon$ desde cada estado de aceptación. Después se elimina cada estado $s$: para cada arista que entra, $p\\to s$, y cada una que sale, $s\\to q$, se añade (o se une con $+$ a la que ya hubiera) la arista

$$p\\xrightarrow{\\ R_{ps}\\,R_{ss}^{*}\\,R_{sq}\\ }q$$

donde $R_{ss}$ es la expresión del bucle de $s$ (si no hay, $\\varepsilon$). Al final solo quedan los dos estados nuevos y la arista que los une es la expresión. Es equivalente a resolver el sistema de ecuaciones del autómata con la **regla de Arden**: $X=RX+S\\Rightarrow X=R^{*}S$. El orden de eliminación no cambia el lenguaje, pero sí lo larga que sale la expresión: la herramienta quita primero los estados que menos aristas crean. Los estados inaccesibles o que no llevan a ningún estado de aceptación se descartan.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `AFD de las palabras con un **número par de aes** sobre $\\{a,b\\}$, con estados $e$ (par, inicial y final) y $o$ (impar): $e\\xrightarrow{a}o$, $e\\xrightarrow{b}e$, $o\\xrightarrow{a}e$, $o\\xrightarrow{b}o$. Al eliminar $o$, la arista $e\\to e$ pasa a ser $b+ab^{*}a$ (el bucle $b$ de $e$ unido al camino $e\\xrightarrow{a}o\\xrightarrow{b^*}o\\xrightarrow{a}e$). Con el nuevo inicio y el nuevo final, la expresión es $(b+ab^{*}a)^{*}$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios «de AFD a expresión regular» de Autómatas, Lenguajes Formales y Computabilidad. Las expresiones que salen son correctas, pero no siempre las más cortas: dos expresiones distintas pueden dar el mismo lenguaje. Para comprobar si la tuya y la de la herramienta describen lo mismo, pásalas a autómata con la herramienta de Thompson y compáralos con la de equivalencia de AFD.`,
  },
]
