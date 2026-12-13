import type { ToolSection } from "../registry.ts"

export const independenceContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `El contraste **$\\chi^2$ de independencia** analiza una tabla de contingencia para decidir si dos variables categóricas están asociadas. Calcula las frecuencias esperadas, el estadístico, el p-valor, la decisión y la V de Cramér como medida de la intensidad. El mismo cálculo sirve para el contraste de **homogeneidad**.`,
  },
  {
    title: "Fórmulas",
    body: `En una tabla de $f$ filas y $c$ columnas con $N$ observaciones:

$$E_{ij}=\\frac{(\\text{total fila }i)(\\text{total columna }j)}{N},\\qquad \\chi^2=\\sum_{i,j}\\frac{(O_{ij}-E_{ij})^2}{E_{ij}}$$

$$\\nu=(f-1)(c-1),\\qquad V=\\sqrt{\\frac{\\chi^2}{N\\cdot\\min(f-1,\\,c-1)}}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Se pregunta a 120 estudiantes de dos grados por una de tres preferencias y salen las filas $30, 20, 10$ y $20, 25, 15$.

Las esperadas son $25$, $22{,}5$ y $12{,}5$ en cada fila, y

$$\\chi^2=3{,}55556,\\qquad \\nu=2,\\qquad \\chi^2_{2;\\,0{,}95}=5{,}99146$$

El p-valor es $0{,}169013$: **no se rechaza** la independencia.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando cada individuo se clasifica según dos características y tienes los recuentos. Conviene que todas las esperadas sean al menos 5. Que haya asociación no implica causalidad, y con muestras muy grandes un efecto minúsculo sale significativo: mira también la V de Cramér.`,
  },
]
