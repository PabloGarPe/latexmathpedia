import type { ToolSection } from "../registry.ts"

export const latexTableContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Convierte datos pegados desde una **hoja de cálculo** (tabuladores) o un **CSV** (separado por «;» o «,») en una tabla de LaTeX lista para pegar: \`tabular\` clásico o \`booktabs\`, con alineación por columna, primera fila en negrita, título, etiqueta y **celdas combinadas**. La vista previa te deja comprobar el resultado antes de copiarlo.`,
  },
  {
    title: "Detalles",
    body: `Los caracteres especiales de LaTeX (\`& % $ # _ { } ~ ^\`) se **escapan** automáticamente para que no rompan la compilación. Un «<» en una celda la fusiona con la de su izquierda mediante \`\\multicolumn\`. El estilo booktabs usa \`\\toprule\`, \`\\midrule\` y \`\\bottomrule\` y evita las líneas verticales; para usarlo hay que cargar el paquete \`booktabs\`. Si una fila tiene menos celdas que las demás se rellena con celdas vacías.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Los datos «Asignatura, Créditos / Álgebra, 6» con alineación \`lc\` producen \`\\begin{tabular}{lc}\`, la cabecera en negrita, \`\\midrule\` y la fila \`Álgebra & 6 \\\\\`. Si una celda contiene «A&B», se escribe \`A\\&B\`.`,
  },
]
