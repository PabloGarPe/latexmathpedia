import type { ToolSection } from "../registry.ts"

export const regexToAutomatonContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Pasa una **expresión regular** a un **AFND con transiciones $\\varepsilon$** con el **método de Thompson**, lo dibuja, comprueba si una palabra pertenece al lenguaje (con la lectura paso a paso) y calcula el **AFD mínimo** equivalente. En la expresión, \`+\` o \`|\` es la unión, la yuxtaposición es la concatenación, \`*\` el cierre de Kleene, \`?\` hace opcional lo anterior, \`ε\` es la palabra vacía y \`∅\` el lenguaje vacío.`,
  },
  {
    title: "Cómo funciona",
    body: `El método de Thompson construye el autómata por recursión sobre la expresión. Cada trozo tiene **un solo estado inicial y uno solo de aceptación**, sin transiciones que entren al inicial ni salgan del final, y se combinan con transiciones $\\varepsilon$:

- $a$: dos estados unidos por una transición con $a$.
- $R+S$: un inicial nuevo con $\\varepsilon$ hacia los iniciales de $R$ y $S$, y los finales de ambos con $\\varepsilon$ hacia un final nuevo.
- $RS$: el final de $R$ se une con $\\varepsilon$ al inicio de $S$.
- $R^*$: $\\varepsilon$ del final de $R$ a su inicio (para repetir) y del nuevo inicio al nuevo final (para cero veces).

Un autómata de Thompson tiene como mucho $2n$ estados para una expresión con $n$ símbolos y operadores. Después, la construcción de subconjuntos y la minimización dan el AFD mínimo.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $(a+b)^*abb$, las palabras sobre $\\{a,b\\}$ que **terminan en \`abb\`**, el autómata de Thompson tiene varias transiciones $\\varepsilon$ y el AFD mínimo, **cuatro estados**: uno por cada prefijo de \`abb\` ya leído al final de la palabra ($\\varepsilon$, $a$, $ab$, $abb$). La palabra \`aabb\` se acepta: la lectura termina en un conjunto que contiene el estado de aceptación.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar a mano los ejercicios de «de expresión regular a autómata» de Autómatas, Lenguajes Formales y Computabilidad, y para ver cuánto crece el autómata de Thompson frente al AFD mínimo. La operación contraria, de autómata a expresión regular, está en la herramienta de eliminación de estados.`,
  },
]
