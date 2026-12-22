import type { ToolSection } from "../registry.ts"

export const cohesionContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La **cohesión** de una clase a partir de qué atributos usa cada método: LCOM4 (componentes conexas), LCOM1 de Chidamber–Kemerer y LCOM\\* de Henderson-Sellers, y los **grupos de métodos** que podrían separarse en clases distintas.`,
  },
  {
    title: "Medidas",
    body: `Se construye el grafo bipartito método–atributo. **LCOM4** es su número de componentes conexas: $1$ es una clase cohesiva y $k>1$ sugiere $k$ responsabilidades (principio de responsabilidad única). **LCOM1** $=\\max(P-Q,0)$, con $P$ los pares de métodos sin atributos comunes y $Q$ los que comparten alguno. **LCOM\\*** $=\\dfrac{m-\\frac1a\\sum_j\\mu(A_j)}{m-1}$, con $m$ métodos, $a$ atributos y $\\mu(A_j)$ los métodos que usan el atributo $A_j$: vale $0$ si todos usan todo y tiende a $1$ cuando cada método usa lo suyo.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Una clase \`Empleado\` con \`calcularSalario\` y \`bonus\` (que usan \`horas\`, \`tarifa\`) y \`imprimir\` y \`exportarPdf\` (que usan \`formato\`, \`nombre\`) tiene $\\mathrm{LCOM4}=2$: son dos clases, el cálculo y la presentación.`,
  },
]
