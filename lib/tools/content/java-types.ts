import type { ToolSection } from "../registry.ts"

export const javaTypesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Con una jerarquía de clases e interfaces que escribes, decide si un **cast** o una **asignación** compilan y si el cast funcionará al ejecutarse, y qué bloque \`catch\` captura una **excepción** (y cuáles son inalcanzables).`,
  },
  {
    title: "Reglas",
    body: `El **tipo estático** es el de la declaración (lo que ve el compilador) y el **tipo dinámico** es la clase del objeto creado con \`new\`. Un **up-cast** (hacia un supertipo) siempre es válido; un **down-cast** compila si hay relación entre los tipos, pero en ejecución lanza \`ClassCastException\` si el objeto no es del tipo pedido. Dos clases sin relación de herencia no se pueden castear entre sí (error de compilación); con una interfaz de por medio sí compila. Una asignación \`T x = e\` compila si el tipo de \`e\` es subtipo de \`T\` (principio de sustitución de Liskov).

En \`try/catch\` se ejecuta el **primer** \`catch\` cuyo tipo es supertipo de la excepción lanzada, y un \`catch\` de un subtipo situado después de uno de su supertipo es un error de compilación. Las excepciones **comprobadas** (las que no son \`RuntimeException\` ni \`Error\`) deben capturarse o declararse con \`throws\`.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con \`Animal x = new Gato();\`, el cast \`(Perro) x\` compila (Perro es subtipo de Animal) pero lanza \`ClassCastException\`, porque el objeto es un Gato. En cambio \`(Gato) perro\` con \`Perro perro\` ni siquiera compila: Perro y Gato son clases hermanas. Con \`catch (Exception e)\` antes de \`catch (IOException e)\`, el segundo es inalcanzable.`,
  },
]
