import type { ToolSection } from "../registry.ts"

export const whileInterpreterContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Ejecuta un **programa While** paso a paso: enseña el estado de las variables tras cada comando, se detiene cuando acaba o al llegar al máximo de pasos que elijas y construye la **tabla de la función que computa** probando el programa con muchas entradas. Sirve para comprobar que un programa hace lo que crees y para ver cómo un bucle puede no parar nunca.

Un programa While computa una función parcial $f:\\mathbb{N}^k\\to\\mathbb{N}$: los valores de entrada se cargan en las variables de entrada, el resto de variables empieza en $0$, y el resultado es el valor de la variable de salida cuando el programa termina. Si no termina, $f$ no está definida en esa entrada.`,
  },
  {
    title: "Sintaxis",
    body: `Los comandos básicos son cuatro: $X := 0$, $X := X + 1$, $X := X - 1$ y el bucle \`while X ≠ 0 do … od\`. La resta es **truncada** ($3-5=0$), porque trabajamos con naturales.

Para escribir programas con comodidad el intérprete admite además:

- asignaciones \`X := Y\`, \`X := n\`, \`X := Y + n\`, \`X := Y - Z\`, \`X := Y + Z\` y \`X := Y * Z\`;
- el condicional \`if A ≠ 0 then … else … fi\`;
- condiciones entre dos variables o números con \`≠\`, \`=\`, \`<\`, \`>\`, \`≤\` y \`≥\`.

Las variantes se aceptan tal cual: \`:=\`, \`←\` o \`=\` para asignar; \`!=\` o \`<>\` por \`≠\`; \`od\`, \`end\` o \`done\` para cerrar el while; \`fi\` o \`end\` para el if. \`X1\`, \`x_1\` y \`X₁\` son la misma variable (también \`y\` e \`Y\`). Los comentarios empiezan por \`#\` o \`//\`. **Un paso** es una asignación o una evaluación de condición.

Si tu asignatura usa otra sintaxis, escríbela con estos símbolos: la herramienta solo exige que cada comando sea uno de los anteriores.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `El programa

\`\`\`
Y := X1
while X2 ≠ 0 do
  Y := Y + 1
  X2 := X2 - 1
od
\`\`\`

computa $f(x_1,x_2)=x_1+x_2$. Con $x_1=3$ y $x_2=4$ ejecuta $1+4\\cdot 3+1=14$ pasos: la primera asignación, cuatro vueltas del bucle (cada una es un test y dos asignaciones) y el test final que lo cierra, y acaba con $Y=7$. La tabla de la función lo confirma en cada fila.

Un programa como \`while X1 ≠ 0 do X2 := X2 + 1 od\` no para para ningún $x_1>0$: la tabla marca esas filas como «no para» y el resultado dice que se agotó el máximo de pasos, que **no** demuestra que no termine: por el problema de la parada no hay forma general de decidirlo.`,
  },
]
