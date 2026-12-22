import type { ToolSection } from "../registry.ts"

export const dynamicDispatchContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dado un conjunto de clases con sus métodos, dice **qué método se ejecuta** en una llamada \`x.metodo(args)\` según el tipo estático de \`x\`, el tipo dinámico del objeto y los tipos de los argumentos.`,
  },
  {
    title: "Dos decisiones distintas",
    body: `1. **En compilación** se elige la *firma* con los tipos **estáticos**: entre los métodos del tipo estático del receptor (y de sus supertipos) cuyos parámetros aceptan los argumentos, se toma el **más específico** (sobrecarga). Si no hay ninguno o hay empate, es un error de compilación.
2. **En ejecución** se busca esa misma firma empezando por la clase **dinámica** del objeto y subiendo por la herencia hasta encontrar su implementación (redefinición o *enlace dinámico*).

Por eso la sobrecarga no depende de la clase real del argumento, y la redefinición no depende del tipo con que se declaró la variable.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con \`Animal: hablar(), come(Animal)\` y \`Perro: hablar(), come(Perro)\`, la llamada \`Animal x = new Perro(); x.hablar()\` ejecuta \`Perro.hablar()\`. Pero \`x.come(p)\`, con \`p\` de tipo \`Perro\`, ejecuta \`Animal.come(Animal)\`: el tipo estático de \`x\` es Animal, que no tiene \`come(Perro)\`, y \`Perro.come(Perro)\` no redefine a \`come(Animal)\` sino que lo sobrecarga.`,
  },
]
