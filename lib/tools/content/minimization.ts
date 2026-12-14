import type { ToolSection } from "../registry.ts"

export const minimizationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dado un **AFD** (o un AFND, que antes se pasa a AFD por subconjuntos), calcula su **autómata mínimo**: el único, salvo el nombre de los estados, con el menor número de estados que reconoce el mismo lenguaje. Muestra la **partición de estados** en cada paso, el grafo del autómata mínimo y su tabla de transiciones.

Antes de empezar quita los estados **inaccesibles** y **completa** el autómata con un estado sumidero (si faltaban transiciones), porque el algoritmo trabaja con la función de transición total.`,
  },
  {
    title: "Cómo funciona",
    body: `Se usa el algoritmo de **partición de estados** (Moore). Dos estados $p$ y $q$ son **equivalentes** si, para toda palabra $w$, $\\hat\\delta(p,w)$ es de aceptación si y solo si lo es $\\hat\\delta(q,w)$. La partición se afina por pasos:

1. $P_0=\\{F,\\ Q\\setminus F\\}$: finales por un lado y no finales por otro.
2. $P_{k+1}$ separa $p$ y $q$ de un mismo bloque si existe un símbolo $a$ con $\\delta(p,a)$ y $\\delta(q,a)$ en bloques distintos de $P_k$.
3. Se para cuando $P_{k+1}=P_k$. Cada bloque es un estado del mínimo.

Es el mismo resultado que la tabla de pares distinguibles (algoritmo de Myhill–Nerode), con otra presentación.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `AFD con seis estados $a,\\dots,f$ sobre $\\{0,1\\}$, inicial $a$ y de aceptación $\\{c,d,e\\}$. Con la herramienta, $P_0=\\{\\{a,b,f\\},\\{c,d,e\\}\\}$. En el primer bloque, $a$ y $b$ van con $1$ a un estado de aceptación ($c$ y $d$) y $f$ no ($f\\xrightarrow{1}f$), así que $P_1=\\{\\{a,b\\},\\{f\\},\\{c,d,e\\}\\}$. En $P_1$ ya no se separa nada: $a$ y $b$ llegan a los mismos bloques, y $c$, $d$ y $e$ también. El mínimo tiene **tres estados**: $\\{a,b\\}$, $\\{c,d,e\\}$ y $\\{f\\}$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar los ejercicios de minimización de AFD de Autómatas y Lenguajes Formales, y para comparar dos autómatas: dos AFD son equivalentes si y solo si sus mínimos son iguales salvo el nombre de los estados (también puedes usar la herramienta de equivalencia de AFD, que además da un contraejemplo). Si quieres saber qué lenguaje reconoce el autómata, pásalo a expresión regular con la herramienta de eliminación de estados.`,
  },
]
