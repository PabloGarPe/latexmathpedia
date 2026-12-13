import type { ToolSection } from "../registry.ts"

export const latexContent: ToolSection[] = [
  {
    title: "Qué hace",
    body: `Un **editor de LaTeX con vista previa en directo** para fórmulas matemáticas. Escribes el código a la izquierda y ves la fórmula renderizada al instante (con KaTeX, el mismo motor que usan los apuntes y los cuestionarios de Mathtexpedia). Si hay un error de sintaxis, te dice qué orden no entiende.

Los botones insertan las construcciones más habituales en la posición del cursor —fracciones, raíces, sumatorios, integrales, matrices, sistemas, letras griegas y símbolos—, y si tienes texto seleccionado lo mete dentro (selecciona \`a+b\`, pulsa «fracción» y obtienes \`\\frac{a+b}{}\`). Después puedes copiar el código tal cual, entre \`$…$\` (en línea) o entre \`$$…$$\` (en bloque), que es lo que necesitas para pegarlo en un comentario, un cuestionario o un documento Markdown.`,
  },
  {
    title: "Exportar, modos y atajos",
    body: `Tienes tres **modos**: fórmula *en bloque* (centrada), *en línea* (como quedaría dentro de una frase) y *texto con* \`$…$\`, para escribir un párrafo en Markdown con fórmulas dentro, tal como se verá en un comentario o un cuestionario.

La fórmula se puede **exportar** como imagen **PNG** (copiarla al portapapeles o descargarla, con fondo transparente o blanco), como **SVG** (descargar o copiar el código) y como **MathML**, que puedes pegar directamente en un documento de Word para obtener una ecuación editable. El SVG incrusta la fórmula con sus tipografías: lo abre cualquier navegador, pero no es un trazado vectorial puro. La imagen sale siempre en negro, también con la web en modo oscuro.

**Atajos**: con el cursor en el cuadro de texto, \`Alt+F\` fracción, \`Alt+R\` raíz, \`Alt+P\` potencia, \`Alt+B\` subíndice, \`Alt+S\` sumatorio, \`Alt+I\` integral, \`Alt+L\` límite y \`Alt+M\` matriz; \`Ctrl+Intro\` copia el LaTeX. Lo último que escribes se guarda **solo en tu navegador** y se recupera la próxima vez (un enlace compartido tiene prioridad); no se envía a ningún servidor.`,
  },
  {
    title: "Órdenes más usadas",
    body: `| Quieres | Escribes | Resultado |
| --- | --- | --- |
| Fracción | \`\\frac{a}{b}\` | $\\frac{a}{b}$ |
| Raíz | \`\\sqrt{x}\`, \`\\sqrt[3]{x}\` | $\\sqrt{x}$, $\\sqrt[3]{x}$ |
| Potencia y subíndice | \`x^{2}\`, \`x_{i}\` | $x^{2}$, $x_{i}$ |
| Sumatorio | \`\\sum_{i=1}^{n} a_i\` | $\\sum_{i=1}^{n} a_i$ |
| Integral | \`\\int_{a}^{b} f(x)\\,dx\` | $\\int_{a}^{b} f(x)\\,dx$ |
| Límite | \`\\lim_{x\\to 0}\` | $\\lim_{x\\to 0}$ |
| Letras griegas | \`\\alpha\\ \\beta\\ \\pi\\ \\Sigma\` | $\\alpha\\ \\beta\\ \\pi\\ \\Sigma$ |
| Comparaciones | \`\\le\\ \\ge\\ \\ne\\ \\approx\` | $\\le\\ \\ge\\ \\ne\\ \\approx$ |
| Conjuntos | \`\\in\\ \\subset\\ \\cup\\ \\cap\` | $\\in\\ \\subset\\ \\cup\\ \\cap$ |

Las llaves \`{ }\` agrupan: \`x^10\` pone solo el 1 como exponente, \`x^{10}\` los dos. Para texto normal dentro de una fórmula usa \`\\text{ … }\`.`,
  },
  {
    title: "Matrices, sistemas y varias líneas",
    body: `Una **matriz** se escribe con un entorno: las columnas se separan con \`&\` y las filas con \`\\\\\`.

$$\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}\\qquad \\begin{vmatrix} 1 & 2 \\\\ 3 & 4 \\end{vmatrix}$$

Usa \`pmatrix\` (paréntesis), \`bmatrix\` (corchetes) o \`vmatrix\` (determinante). Un **sistema de ecuaciones** o una función a trozos va con \`cases\`, y varias líneas alineadas con \`aligned\` (el \`&\` marca dónde se alinean, normalmente antes del \`=\`):

$$\\begin{cases} x + y = 3 \\\\ x - y = 1 \\end{cases}\\qquad \\begin{aligned} (a+b)^2 &= a^2 + 2ab + b^2 \\\\ &= \\dots \\end{aligned}$$`,
  },
  {
    title: "Consejos",
    body: `Usa \`\\left(\` y \`\\right)\` cuando el contenido sea alto (una fracción o una matriz) para que los paréntesis se ajusten a su tamaño, y \`\\,\` para un espacio fino (por ejemplo antes del \`dx\`). **En línea** la fórmula se comprime para encajar en una frase; **en bloque** se centra y se ve a tamaño completo, así que para comprobar cómo quedará en cada sitio puedes cambiar de modo.

KaTeX implementa casi todo el LaTeX matemático, pero no es LaTeX completo: no hay paquetes ni documentos, solo fórmulas. Si lo que escribes se ve bien aquí, funcionará también en los comentarios y cuestionarios de Mathtexpedia, que usan el mismo motor.`,
  },
]
