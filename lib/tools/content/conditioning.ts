import type { ToolSection } from "../registry.ts"

export const conditioningContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Cuánto cambia la solución de $Ax=b$ cuando se perturban los datos (tema 5 de Análisis Numérico Matricial). Dadas $A$, $b$ y una perturbación $\\Delta b$ (y, si quieres, $\\Delta A$), resuelve el sistema exacto y el perturbado con fracciones y da el **error y el residuo** (absolutos y relativos), $\\kappa_1$, $\\kappa_2$ y $\\kappa_\\infty$, las **cotas** teóricas frente al error real, el peor $\\Delta b$ posible, las **cifras que se pierden** ($\\log_{10}\\kappa$) y la **distancia a las matrices singulares**.`,
  },
  {
    title: "Fórmulas",
    body: `$$\\frac{1}{\\kappa(A)}\\frac{\\|\\Delta b\\|}{\\|b\\|}\\le\\frac{\\|\\Delta x\\|}{\\|x\\|}\\le\\kappa(A)\\frac{\\|\\Delta b\\|}{\\|b\\|}$$

$$\\frac{\\|\\Delta x\\|}{\\|x\\|}\\le\\frac{\\kappa(A)}{1-\\kappa(A)\\frac{\\|\\Delta A\\|}{\\|A\\|}}\\left(\\frac{\\|\\Delta b\\|}{\\|b\\|}+\\frac{\\|\\Delta A\\|}{\\|A\\|}\\right)\\quad\\text{si }\\|A^{-1}\\|\\,\\|\\Delta A\\|<1$$

$$\\delta(A)=\\min_{S\\text{ singular}}\\frac{\\|A-S\\|}{\\|A\\|},\\qquad\\delta_2(A)=\\frac{\\sigma_n}{\\sigma_1}=\\frac{1}{\\kappa_2(A)},\\qquad S=A-\\sigma_nu_nv_n^{T}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$$A=\\begin{pmatrix}1&1\\\\1&1{,}01\\end{pmatrix},\\quad b=\\begin{pmatrix}2\\\\2{,}01\\end{pmatrix},\\quad x=\\begin{pmatrix}1\\\\1\\end{pmatrix},\\quad\\Delta b=\\begin{pmatrix}0\\\\-0{,}01\\end{pmatrix}$$

Es $\\kappa_1=\\kappa_\\infty=404{,}01$ y $\\kappa_2\\approx402{,}0$. Con $\\Delta b$ la solución pasa a $\\hat x=(2,0)$: el error relativo es **1** (un 100 %) con un cambio relativo en $b$ de solo $0{,}005$, es decir, una amplificación de 201 (la cota permite hasta 404). Se pierden unas $\\log_{10}404\\approx2{,}6$ cifras, y $\\delta_2(A)=1/402\\approx0{,}0025$: basta cambiar $A$ un $0{,}25\\,\\%$ para hacerla singular.`,
  },
  {
    title: "Cuándo usarla",
    body: `Antes de fiarte de una solución numérica: un residuo pequeño no asegura un error pequeño cuando $\\kappa$ es grande. En cualquier norma se cumple $\\kappa_2/n\\le\\kappa_1\\le n\\,\\kappa_2$ (y lo mismo con $\\kappa_\\infty$), así que los tres números son del mismo orden. La cota con $\\Delta A$ exige $\\|A^{-1}\\|\\|\\Delta A\\|<1$, que asegura que $A+\\Delta A$ sigue siendo invertible.`,
  },
]
