import type { ToolSection } from "../registry.ts"

export const iterativeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve un sistema $Ax=b$ con los métodos de **Jacobi**, **Gauss-Seidel** y **SOR**: tabla de iteraciones, matriz de iteración $B$, su **radio espectral**, criterios de convergencia, gráfico del residuo y el $\\omega$ óptimo de SOR en matrices tridiagonales. Añade las **cotas de error a priori y a posteriori** con la norma que elijas, el número de iteraciones que garantizan una tolerancia y su comparación con el error real.`,
  },
  {
    title: "Fórmulas",
    body: `Con $A=D+L+U$, los tres son $x^{(k+1)}=Bx^{(k)}+c$:

$$B_J=-D^{-1}(L+U),\\qquad B_{GS}=-(D+L)^{-1}U$$

$$B_\\omega=(D+\\omega L)^{-1}\\big((1-\\omega)D-\\omega U\\big)$$

El método converge para cualquier $x^{(0)}$ si y solo si $\\rho(B)<1$. Si $A$ es tridiagonal y los autovalores de $B_J$ son reales con $\\rho(B_J)<1$:

$$\\omega^*=\\frac{2}{1+\\sqrt{1-\\rho(B_J)^2}}$$

Si $\\|B\\|<1$ en alguna norma inducida:

$$\\|x^*-x^{(k)}\\|\\le\\frac{\\|B\\|^{k}}{1-\\|B\\|}\\|x^{(1)}-x^{(0)}\\|\\quad\\text{(a priori)}$$

$$\\|x^*-x^{(k)}\\|\\le\\frac{\\|B\\|}{1-\\|B\\|}\\|x^{(k)}-x^{(k-1)}\\|\\quad\\text{(a posteriori)}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $A=\\begin{pmatrix}4&-1&0\\\\-1&4&-1\\\\0&-1&4\\end{pmatrix}$ y $b=(3,2,3)^T$, con solución $(1,1,1)$: $\\rho(B_J)=0{,}353553$ y $\\rho(B_{GS})=0{,}125=\\rho(B_J)^2$. Desde el vector nulo y con tolerancia $10^{-6}$, Jacobi necesita 15 iteraciones y Gauss-Seidel 9.

Para Jacobi, $\\|B_J\\|_\\infty=\\tfrac12$ y $\\|x^{(1)}-x^{(0)}\\|_\\infty=\\tfrac34$, así que la cota a priori garantiza error menor que $10^{-6}$ a partir de $k=21$, mientras que el error real baja de $10^{-6}$ en la iteración 14: la cota es segura, no ajustada.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para sistemas grandes y dispersos, donde una factorización es cara, y para comprobar iteraciones hechas a mano. Comprueba antes la dominancia diagonal: reordenar las ecuaciones puede convertir un método que diverge en uno que converge. Las cotas sirven para decidir cuántas iteraciones hacer sin conocer la solución; si $\\rho(B)<1$ pero $\\|B\\|\\ge1$ con la norma elegida, prueba otra norma o una potencia $B^m$.`,
  },
]
