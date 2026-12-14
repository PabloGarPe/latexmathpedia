import type { ToolSection } from "../registry.ts"

export const svdContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula la **descomposición en valores singulares** $A=U\\Sigma V^T$ completa y reducida, la **pseudoinversa de Moore-Penrose** y la mejor **aproximación de rango $k$**, y comprime una imagen en escala de grises para ver qué guarda cada valor singular.`,
  },
  {
    title: "Fórmulas",
    body: `$$A=\\sum_{i=1}^{r}\\sigma_iu_iv_i^T,\\qquad\\sigma_i=\\sqrt{\\lambda_i(A^TA)},\\qquad A^+=\\sum_{i=1}^{r}\\frac{1}{\\sigma_i}v_iu_i^T$$

**Eckart-Young**: $A_k=\\sum_{i\\le k}\\sigma_iu_iv_i^T$ es la matriz de rango $k$ más cercana a $A$, con $\\|A-A_k\\|_2=\\sigma_{k+1}$ y $\\|A-A_k\\|_F^2=\\sum_{i>k}\\sigma_i^2$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $A=\\begin{pmatrix}1&2\\\\3&4\\\\5&6\\end{pmatrix}$ los valores singulares son $\\sigma_1=9{,}525518$ y $\\sigma_2=0{,}514301$, así que la mejor aproximación de rango 1 comete un error $\\|A-A_1\\|_2=0{,}514301$.

Una imagen de $64\\times64$ tiene $4096$ píxeles; con rango $k$ bastan $k(64+64+1)$ números: con $k=8$, $1032$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para rango, condicionamiento, sistemas sin solución única y compresión de datos. La pseudoinversa da la solución de [mínimos cuadrados](/herramientas/minimos-cuadrados) de norma mínima.`,
  },
]
