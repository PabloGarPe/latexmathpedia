import type { ToolSection } from "../registry.ts"

export const ieee754Content: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Codifica un número en **IEEE 754** de 32 o 64 bits y decodifica bits o hexadecimal, mostrando signo, exponente, mantisa, el valor exacto almacenado y el error de redondeo.`,
  },
  {
    title: "Fórmulas",
    body: `$$x=(-1)^s\\times(1{,}M)_2\\times 2^{E-\\text{sesgo}}$$

El sesgo es 127 en simple (8 bits de exponente, 23 de mantisa) y 1023 en doble (11 y 52). Casos especiales: $E=0$ es cero o **subnormal** $(0{,}M)_2\\times 2^{1-\\text{sesgo}}$; $E$ a unos es infinito ($M=0$) o NaN.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$-6{,}25=-110{,}01_2=-1{,}1001_2\\times 2^{2}$. Entonces $s=1$, $E=2+127=129=10000001_2$ y la mantisa es $1001$ seguido de ceros:

$$1\\;10000001\\;10010000000000000000000=\\texttt{0xC0C80000}$$`,
  },
  {
    title: "Cuándo usarla",
    body: `Para entender por qué $0{,}1+0{,}2\\ne0{,}3$: ni $0{,}1$ ni $0{,}2$ son finitos en binario, así que se guardan redondeados. El redondeo por defecto es al más próximo y, en caso de empate, al de mantisa par.`,
  },
]
