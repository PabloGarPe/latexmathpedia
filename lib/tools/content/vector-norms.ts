import type { ToolSection } from "../registry.ts"

export const vectorNormsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Las normas **vectoriales** 1, 2, $\\infty$ y $p$ de un vector, su **bola unidad** dibujada en el plano, la **regla del paralelogramo** (para saber si una norma sale de un producto escalar) y las desigualdades de **equivalencia** de normas. Compara el **radio espectral** con las normas matriciales inducidas y la sucesión $\\|A^k\\|^{1/k}$, y calcula la **aproximación de rango menor** (Eckart-Young) con su error real.`,
  },
  {
    title: "Fórmulas",
    body: `$$\\|x\\|_1=\\sum|x_i|,\\quad\\|x\\|_2=\\sqrt{\\sum x_i^2},\\quad\\|x\\|_\\infty=\\max|x_i|,\\quad\\|x\\|_p=\\Big(\\sum|x_i|^p\\Big)^{1/p}$$

$$\\|x\\|_\\infty\\le\\|x\\|_2\\le\\|x\\|_1\\le\\sqrt n\\,\\|x\\|_2\\le n\\,\\|x\\|_\\infty$$

$$\\rho(A)\\le\\|A\\|,\\qquad \\rho(A)=\\lim_{k\\to\\infty}\\|A^k\\|^{1/k}$$

$$\\|A-A_k\\|_2=\\sigma_{k+1},\\qquad \\|A-A_k\\|_F=\\sqrt{\\textstyle\\sum_{i>k}\\sigma_i^2}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $x=(3,-4,12)$: $\\|x\\|_1=19$, $\\|x\\|_2=13$ y $\\|x\\|_\\infty=12$, y se cumple $12\\le13\\le19\\le\\sqrt3\\cdot13\\approx22{,}5\\le36$.

Para $x=e_1$ e $y=e_2$, la norma 2 cumple $\\|x+y\\|^2+\\|x-y\\|^2=4=2\\|x\\|^2+2\\|y\\|^2$, pero la norma 1 da $8\\ne4$ y la $\\infty$ también falla: no vienen de un producto escalar.

Con $A=\\begin{pmatrix}0{,}5&10\\\\0&0{,}5\\end{pmatrix}$, $\\rho(A)=0{,}5$ pero $\\|A\\|_\\infty=10{,}5$: ninguna norma inducida pequeña, y $\\|A^k\\|^{1/k}$ solo se acerca a $0{,}5$ despacio.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para visualizar qué mide cada norma (la bola de la 1 es un rombo, la de la 2 un círculo y la de la $\\infty$ un cuadrado) y para recordar que $\\rho$ **no es una norma**: $\\rho(A)=\\rho(B)=0$ con $A=\\begin{pmatrix}0&1\\\\0&0\\end{pmatrix}$ y $B=\\begin{pmatrix}0&0\\\\1&0\\end{pmatrix}$, y sin embargo $\\rho(A+B)=1$. Cuando la matriz es normal, $\\|A\\|_2=\\rho(A)$.`,
  },
]
