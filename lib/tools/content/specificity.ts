import type { ToolSection } from "../registry.ts"

export const specificityContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula la **especificidad** $(a,b,c)$ de uno o varios selectores CSS, la desglosa componente a componente y dice **cuál gana en la cascada**. Entiende \`:is()\`, \`:where()\`, \`:not()\`, \`:has()\` y \`:nth-child(… of S)\`, y deja marcar un selector con \`!important\` o añadir el estilo en línea.

Cuando dos reglas distintas llegan al mismo elemento y la misma propiedad, el navegador decide con este orden: primero la **importancia** (\`!important\`), después el **estilo en línea**, luego la **especificidad** del selector y, si siguen empatadas, **la regla que va más tarde** en la hoja.`,
  },
  {
    title: "Fórmulas",
    body: `La especificidad es una terna que se compara de izquierda a derecha, sin llevarse nada de una columna a la siguiente (diez clases no valen un id):

- $a$: número de selectores de **id** (\`#menu\`);
- $b$: número de **clases** (\`.activo\`), **atributos** (\`[type=text]\`) y **pseudoclases** (\`:hover\`);
- $c$: número de **tipos** (\`div\`) y **pseudoelementos** (\`::before\`).

El selector universal \`*\` y los combinadores (\` \`, \`>\`, \`+\`, \`~\`) no suman. Las pseudoclases funcionales siguen sus propias reglas:

$$\\mathtt{:is}(S_1,\\dots,S_n)=\\mathtt{:not}(S_1,\\dots,S_n)=\\mathtt{:has}(S_1,\\dots,S_n)=\\max_i S_i$$

$$\\mathtt{:where}(S_1,\\dots,S_n)=(0,0,0)$$

y \`:nth-child(2n+1 of S)\` vale $(0,1,0)$ más el mayor de los $S$ de su \`of\`.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con los selectores

\`\`\`
nav a
.menu a:hover
#cabecera a
a:where(#cabecera)
\`\`\`

valen $(0,0,2)$, $(0,2,1)$, $(1,0,1)$ y $(0,0,1)$, porque en el último \`:where()\` anula el id. Gana \`#cabecera a\`: tiene un id y los otros ninguno, y el primer componente decide aunque \`.menu a:hover\` tenga dos clases y una pseudoclase. Si se añade \`a:is(#cabecera, .menu)\` es $(1,0,1)$ y **empata** con \`#cabecera a\`; gana el que esté escrito después.

\`!important\` no cambia la especificidad: cambia de nivel. Con \`a !important\` y \`#x #y #z\` gana \`a\`, aunque su especificidad sea mucho menor.

No se tienen en cuenta las capas (\`@layer\`) ni los ámbitos (\`@scope\`), que se comparan antes que la especificidad.`,
  },
]
