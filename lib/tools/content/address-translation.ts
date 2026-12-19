import type { ToolSection } from "../registry.ts"

export const addressTranslationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Traduce **direcciones lógicas a físicas** con paginación de un nivel: separa el número de página del desplazamiento, consulta la tabla de páginas y compone la dirección física o indica el **fallo de página** cuando la página no está en memoria.`,
  },
  {
    title: "Fórmulas",
    body: `Con páginas de $P=2^d$ bytes y una dirección lógica $A$:

$$\\text{página}=\\left\\lfloor \\frac{A}{P}\\right\\rfloor,\\qquad \\text{desplazamiento}=A \\bmod P,\\qquad A_{\\text{física}}=\\text{marco}\\cdot P+\\text{desplazamiento}$$

En una dirección de $n$ bits, los $d$ de menor peso son el desplazamiento y los $n-d$ restantes la página: hay $2^{n-d}$ páginas.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Páginas de 1024 bytes y la página 2 en el marco 9. La dirección lógica $2100=2\\cdot1024+52$ tiene página 2 y desplazamiento 52, así que su dirección física es $9\\cdot1024+52=9268$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios de gestión de memoria de Sistemas Operativos: comprueba tus traducciones a mano y practica con otros tamaños de página (siempre potencias de 2) y otras tablas.`,
  },
]
