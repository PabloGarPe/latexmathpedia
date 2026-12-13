import type { ToolSection } from "../registry.ts"

export const baseConverterContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Convierte números entre **binario, octal, decimal y hexadecimal**, también con parte fraccionaria, y enseña las divisiones, las multiplicaciones y la suma posicional. El cálculo es exacto y detecta las cifras que se repiten.`,
  },
  {
    title: "Fórmulas",
    body: `De base $b$ a decimal, cada cifra pesa una potencia de la base:

$$(d_{n}\\dots d_0{,}d_{-1}\\dots d_{-m})_b=\\sum_{i=-m}^{n}d_i\\,b^{i}$$

De decimal a base $b$: la parte entera se divide entre $b$ repetidamente (los restos, de abajo arriba) y la fraccionaria se multiplica por $b$ (las partes enteras, de arriba abajo).`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para pasar $156{,}375$ a binario: las divisiones de $156$ entre 2 dan $10011100$, y para la fracción

$$0{,}375\\times2=0{,}75,\\quad 0{,}75\\times2=1{,}5,\\quad 0{,}5\\times2=1{,}0$$

así que $156{,}375=10011100{,}011_2$. En cambio $0{,}1$ no termina en binario: es $0{,}0(0011)_2$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En Fundamentos de Computadores y siempre que leas direcciones, máscaras o volcados de memoria. Atajo: entre binario y hexadecimal se agrupan los bits de 4 en 4, y entre binario y octal de 3 en 3.`,
  },
]
