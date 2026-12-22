import type { ToolSection } from "../registry.ts"

export const matrixLatexContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Convierte una **matriz** o un **sistema de ecuaciones** escrito «a lo bruto» en código LaTeX: \`pmatrix\`, \`bmatrix\`, \`vmatrix\`…, **matriz ampliada** con la barra vertical, sistema con llave (\`cases\`) o alineado por el signo igual. Para los sistemas escribe además la forma matricial $A\\mathbf{x}=\\mathbf{b}$. Todo con vista previa.`,
  },
  {
    title: "Cómo interpreta",
    body: `En las matrices cada línea es una fila y los valores se separan por espacios: se convierten las fracciones (\`1/2\` → \`\\frac{1}{2}\`), las raíces (\`sqrt(2)\`), las letras griegas (\`pi\`), los decimales con coma (\`3,5\` → \`3{,}5\`) y los subíndices (\`x1\` → \`x_{1}\`). En los sistemas se pasan todas las incógnitas a la izquierda y los números a la derecha, se ordenan las variables y se quitan los coeficientes 1 y los términos nulos: \`x + y = y + 3\` queda \`x = 3\`.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El sistema \`2x + 3y = 5\` y \`x - y = 1\` se escribe con \`\\begin{cases}\` y, como matriz ampliada, \`\\left(\\begin{array}{cc|c} 2 & 3 & 5 \\\\ 1 & -1 & 1 \\end{array}\\right)\`. En forma matricial: $\\begin{pmatrix}2&3\\\\1&-1\\end{pmatrix}\\begin{pmatrix}x\\\\y\\end{pmatrix}=\\begin{pmatrix}5\\\\1\\end{pmatrix}$.`,
  },
]
