import type { ToolSection } from "../registry.ts"

export const roundingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Muestra los **errores de redondeo** en coma flotante de 64 y 32 bits: el **épsilon de máquina**, el error relativo exacto de una operación, tres ejemplos de **cancelación catastrófica** con su reformulación estable y la **suma compensada de Kahan** frente a la suma ingenua.`,
  },
  {
    title: "Fórmulas",
    body: `Cada número se guarda con un error relativo de como mucho $u=\\varepsilon/2$:

$$fl(x)=x(1+\\delta),\\qquad|\\delta|\\le u,\\qquad\\varepsilon_{\\text{doble}}=2^{-52},\\ \\varepsilon_{\\text{simple}}=2^{-23}$$

Restar números casi iguales amplifica los errores que ya traen; reescribir la expresión sin la resta lo evita:

$$\\sqrt{x+1}-\\sqrt x=\\frac{1}{\\sqrt{x+1}+\\sqrt x},\\qquad\\frac{1-\\cos x}{x^2}=\\frac{2\\sin^2(x/2)}{x^2}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En doble precisión, $0{,}1+0{,}2$ da $0{,}30000000000000004$, con un error relativo de $1{,}48\\cdot10^{-16}$. Y $\\sqrt{10^{15}+1}-\\sqrt{10^{15}}$ da $1{,}863\\cdot10^{-8}$ cuando el valor es $1{,}581\\cdot10^{-8}$: un 18 % de error. En simple precisión, sumar $0{,}1$ cien mil veces da $9998{,}56$; con Kahan, $10000$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para entender por qué un cálculo correcto sobre el papel da un resultado malo en el ordenador, y para elegir la forma estable de una expresión. Para ver cómo se guarda un número bit a bit, usa el [conversor IEEE 754](/herramientas/ieee-754).`,
  },
]
