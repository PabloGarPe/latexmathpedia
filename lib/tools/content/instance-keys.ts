import type { ToolSection } from "../registry.ts"

export const instanceKeysContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Para una tabla de datos que pegas, halla las **superclaves**, las **claves candidatas** y las **dependencias funcionales** mínimas que cumplen sus filas.`,
  },
  {
    title: "Definiciones",
    body: `Un conjunto de atributos $K$ es una **superclave** si no hay dos filas distintas con los mismos valores en $K$ (equivale a $K\\to R$). Es **clave candidata** si es superclave y ninguno de sus subconjuntos propios lo es; la **clave primaria** es la candidata que se elige. Los atributos que están en alguna clave candidata son **primos**. Una dependencia $X\\to A$ se cumple si filas con el mismo valor en $X$ tienen el mismo en $A$.

Una instancia solo puede **refutar** una dependencia (con dos filas que la violan), nunca demostrarla: las claves y dependencias de verdad son restricciones del esquema.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En \`(dni, nombre, dept)\` con filas \`(1, Ana, A)\`, \`(2, Ana, A)\`, \`(3, Luis, B)\` la única clave candidata es \`{dni}\` (el nombre se repite), y se cumplen \`dni → nombre\`, \`dni → dept\` y \`nombre → dept\`.`,
  },
]
