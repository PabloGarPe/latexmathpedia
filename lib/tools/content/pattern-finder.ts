import type { ToolSection } from "../registry.ts"

export const patternFinderContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Busca patrones de diseño **por lo que se ve en el código** en lugar de por su nombre. Escribe una palabra clave (\`instanceof\`, \`switch\`, \`new\`, \`herencia\`…) o elige qué quieres poder cambiar sin rediseñar y se muestran los síntomas y el patrón o refactorización hacia el que apuntan.`,
  },
  {
    title: "Cómo se usa",
    body: `La columna central es **la pregunta que separa candidatos parecidos**: si la respuesta es «no», el patrón no encaja. Todos los patrones nacen del mismo esquema: una decisión escrita en muchos sitios que, al cambiar, obliga a tocarlos todos; el remedio es una **indirección** (interfaz, objeto intermedio o método abstracto) que concentre esa decisión. Antes de aplicar uno comprueba que compensa: cada patrón cuesta clases e indirección, y no hace el sistema flexible en general sino ante un tipo concreto de cambio.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Un método con un \`switch\` sobre un \`enum\` que elige cómo calcular el envío, repetido en varias operaciones: si la variante la elige alguien de fuera y puede cambiar en ejecución, el patrón es **Strategy**; si en cambio la cambian las propias operaciones y se puede dibujar como diagrama de estados, es **State**. Esa pregunta es la columna central de la tabla.`,
  },
]
