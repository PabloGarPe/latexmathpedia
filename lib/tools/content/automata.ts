import type { ToolSection } from "../registry.ts"

export const automataContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Un **simulador de autómatas finitos**: defines el autómata escribiendo sus transiciones, indicas el estado inicial y los de aceptación, y la herramienta lee una palabra **símbolo a símbolo** mostrando en cada paso el conjunto de estados activos, y te dice si la **acepta o la rechaza**. Funciona con **AFD** (deterministas), **AFND** (con varios destinos por símbolo) y **AFND con transiciones $\\varepsilon$**.

Dibuja el **grafo del autómata** (estado inicial con flecha, estados de aceptación con doble círculo, bucles y aristas curvas) y resalta los estados donde termina la lectura. Si el autómata no es determinista, además calcula el **AFD equivalente** por **construcción de subconjuntos** y te enseña su tabla de transiciones y su grafo. Sirve para comprobar a mano los ejercicios de Autómatas, Lenguajes Formales y Computabilidad.`,
  },
  {
    title: "Cómo se escribe el autómata",
    body: `Una transición por línea, con el formato \`origen, símbolo -> destino\`. En un AFND, los varios destinos van separados por comas. La transición vacía se escribe \`ε\` (también vale \`eps\` o \`lambda\`) y los símbolos son de **un solo carácter**. Las líneas que empiezan por \`#\` son comentarios. Los estados no hace falta declararlos: son los que aparecen.

\`\`\`
q0, a -> q0, q1
q0, b -> q0
q1, b -> q2
\`\`\`

Ese es el AFND de las palabras sobre $\\{a,b\\}$ que **terminan en \`ab\`**, con estado inicial \`q0\` y de aceptación \`q2\`.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con el autómata anterior, la palabra $aab$ se lee así:

| Paso | Símbolo | Estados activos |
| --- | --- | --- |
| 0 | — | $\\{q_0\\}$ |
| 1 | $a$ | $\\{q_0,q_1\\}$ |
| 2 | $a$ | $\\{q_0,q_1\\}$ |
| 3 | $b$ | $\\{q_0,q_2\\}$ |

Al terminar hay un estado de aceptación ($q_2$) entre los activos: **se acepta**. Con $aba$ se acaba en $\\{q_0,q_1\\}$ y se rechaza.

**AFD equivalente.** Partiendo de $\\{q_0\\}$ y calculando, para cada conjunto y cada símbolo, a qué conjunto se llega, salen solo tres estados: $\\{q_0\\}\\xrightarrow{a}\\{q_0,q_1\\}$, $\\{q_0\\}\\xrightarrow{b}\\{q_0\\}$, $\\{q_0,q_1\\}\\xrightarrow{b}\\{q_0,q_2\\}$, y así sucesivamente. Es de aceptación todo conjunto que contenga a $q_2$, es decir, $\\{q_0,q_2\\}$.`,
  },
  {
    title: "Conceptos que usa",
    body: `La **clausura-$\\varepsilon$** de un conjunto de estados son todos los que se alcanzan desde él usando solo transiciones vacías (incluidos ellos). Al leer un símbolo, se mueve el conjunto con ese símbolo y se vuelve a cerrar; al empezar, se cierra el estado inicial.

La **construcción de subconjuntos** demuestra que todo AFND tiene un AFD equivalente: cada estado del AFD es un conjunto de estados del AFND, con $\\delta_D(S,a)=\\varepsilon\\text{-cl}\\big(\\bigcup_{q\\in S}\\delta(q,a)\\big)$, y es de aceptación si contiene alguno de aceptación. En el peor caso el AFD tiene $2^n$ estados (por ejemplo, «la $n$-ésima letra desde el final es una $a$»); la herramienta solo construye los **alcanzables** y avisa si pasan de 200. El conjunto vacío $\\varnothing$ hace de estado «sumidero».`,
  },
]
