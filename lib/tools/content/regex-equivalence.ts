import type { ToolSection } from "../registry.ts"

export const regexEquivalenceContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Comprueba si **dos expresiones regulares definen el mismo lenguaje**; si no, da la **palabra más corta** que acepta una y no la otra. También cuenta cuántas palabras de cada longitud acepta cada expresión y lista las de la primera.`,
  },
  {
    title: "Cómo se decide",
    body: `Cada expresión se pasa a un AFND-ε con el método de Thompson y a un **AFD completo** sobre el alfabeto común. Después se recorre en anchura el autómata producto desde el par de estados iniciales: si se llega a un par donde uno acepta y el otro no, la palabra que lleva hasta allí es un contraejemplo (el más corto, por ser anchura); si no, los lenguajes son iguales. Las identidades clásicas que se comprueban así: $(a|b)^*=(a^*b^*)^*$, $a^*a=aa^*=a^+$, $(a^*)^*=a^*$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$(ab)^*$ y $a^*b^*$ no son equivalentes: $a^*b^*$ acepta «$a$» y $(ab)^*$ no, y esa es la palabra más corta que los distingue. Por el contrario, $(a|b)^*$ y $(a^*b^*)^*$ aceptan las mismas $2^n$ palabras de longitud $n$.`,
  },
]
