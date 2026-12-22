import type { ToolSection } from "../registry.ts"

export const hashFunctionsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La **posición de una clave en una tabla hash** de tamaño $n$ con las funciones de los apuntes de Estructura de Datos, enseñando el cálculo paso a paso. Para claves enteras: aritmética modular, plegamiento y mitad del cuadrado. Para cadenas: suma de códigos ASCII, pesos de 27 sobre las primeras letras, pesos de 32 y regla de Horner.`,
  },
  {
    title: "Las funciones",
    body: `- **Modular:** $h(u)=u \\bmod n$.
- **Plegamiento:** se parte la clave en trozos de $g$ dígitos de izquierda a derecha, se suman y se toma el resto: $h(u)=\\left(\\sum p_i\\right)\\bmod n$.
- **Mitad del cuadrado:** se eleva la clave al cuadrado y se toman tantos dígitos centrales como tiene $n-1$; luego, el resto módulo $n$.
- **ASCII:** suma de los códigos de los caracteres, módulo $n$. Colisiona con los anagramas (*cosa*, *saco*, *caso*).
- **Pesos de 27:** $\\sum \\text{ASCII}(u_i)\\cdot 27^{k-1-i}$ sobre las primeras $k$ letras, módulo $n$. Reparte mejor, pero colisionan las palabras que empiezan igual.
- **Pesos de 32 y Horner:** $\\sum \\text{ASCII}(u_i)\\cdot 32^{m-1-i}$ sobre toda la cadena; Horner evalúa lo mismo con $m-1$ multiplicaciones, así que ambos dan siempre el mismo resultado.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $n=100$: la clave $44564$ va a la posición $44564\\bmod 500=64$ en una tabla de 500; $445642$ plegada de 3 en 3 da $(445+642)\\bmod 100=87$; $4456^2=19855936$ y sus dos dígitos centrales son $55$. Para la cadena «GATO» (códigos 71, 65, 84, 79): por ASCII, $299\\bmod 100=99$; por pesos de 27 con $k=3$, $53598\\bmod 100=98$; por pesos de 32 o Horner, $2\\,395\\,855\\bmod 100=55$.`,
  },
  {
    title: "Detalles",
    body: `Con un número impar de cifras sobrantes en la mitad del cuadrado, se toma el bloque central desplazado a la izquierda. Conviene que el tamaño de la tabla sea un número primo próximo al número de claves. Para insertar claves en una tabla y ver colisiones y redispersión, usa el visualizador de tablas hash.`,
  },
]
