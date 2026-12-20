import type { ToolSection } from "../registry.ts"

export const xpathContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Comprueba si un documento **XML está bien formado** (y, si no, te dice en qué línea y columna falla y por qué), **evalúa expresiones XPath** sobre él y marca en el **árbol DOM** los nodos que coinciden. También puede **validar el documento contra un esquema XSD** (con libxml2 compilado a WebAssembly, que solo se descarga al pulsar el botón). Sirve para probar consultas antes de ponerlas en una hoja XSLT o en un programa.

Todo lo hace el propio navegador, con \`DOMParser\` y \`document.evaluate\`, sin enviar el documento a ningún servidor y sin librerías. Por eso el XPath es el **1.0**, el que implementan los navegadores.`,
  },
  {
    title: "Fórmulas",
    body: `Un documento está **bien formado** si cumple las reglas sintácticas de XML:

- tiene **un solo elemento raíz**;
- cada etiqueta que se abre se cierra, y en orden (\`<a><b></b></a>\`, nunca \`<a><b></a></b>\`);
- los valores de los atributos van **entre comillas** y no se repiten en un elemento;
- los caracteres \`<\` y \`&\` del texto se escriben \`&lt;\` y \`&amp;\`.

Una expresión XPath es una ruta de **pasos** \`eje::prueba[predicado]\`. Las abreviaturas más usadas:

| Escribes | Significa |
|---|---|
| \`/a/b\` | hijos \`b\` de la raíz \`a\` |
| \`//b\` | cualquier \`b\`, a cualquier profundidad |
| \`@id\` | el atributo \`id\` |
| \`b[2]\`, \`b[last()]\` | el segundo / el último \`b\` |
| \`b[@x > 3]\` | los \`b\` cuyo atributo \`x\` es mayor que 3 |
| \`text()\` | los nodos de texto |
| \`..\` y \`.\` | el padre y el propio nodo |

Hay funciones como \`count()\`, \`sum()\`, \`contains()\`, \`starts-with()\`, \`position()\` y \`string()\`. El resultado puede ser un conjunto de nodos, un número, un texto o un valor lógico.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con el documento de ejemplo (tres \`<libro>\` con \`anyo\` 1999, 2005 y 2010):

- \`//libro\` selecciona 3 nodos;
- \`//libro[@anyo > 2000]/titulo\` selecciona 2 (\`El túnel\` y \`Ficciones\`), porque la comparación convierte el atributo a número;
- \`//libro[last()]/@id\` es el atributo \`c3\`;
- \`count(//libro)\` vale 3 y \`sum(//precio)\` vale 35,5.

Si quitas el cierre de un \`<precio>\`, el navegador indica la línea y la columna donde ya no cuadran las etiquetas. Ten en cuenta que, si el documento declara un espacio de nombres por defecto (\`xmlns="…"\`), XPath 1.0 no deja escribir \`//libro\`: hay que usar \`//*[local-name()='libro']\`.

La validación contra un **esquema XSD** usa xmllint-wasm (libxml2) y los mensajes salen en inglés. **No valida con DTD**: la compilación de esa biblioteca no incluye esa opción. Los errores de «bien formado» sí salen traducidos y con línea y columna.`,
  },
]
