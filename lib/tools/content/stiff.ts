import type { ToolSection } from "../registry.ts"

export const stiffContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dado un sistema lineal $y'=Ay$ de dimensión 2, dice si un método y un paso $h$ son **absolutamente estables**: sitúa cada $h\\lambda$ en la región de estabilidad y compara la solución aproximada con la exacta.`,
  },
  {
    title: "Fórmulas",
    body: `Un método de un paso aplicado a $y'=\\lambda y$ da $y_{n+1}=R(h\\lambda)\\,y_n$. En un sistema diagonalizable cada componente se multiplica por $R(h\\lambda_j)$, así que hace falta

$$h\\lambda_j\\in D=\\{z\\in\\mathbb C:\\ \\lvert R(z)\\rvert\\le1\\}\\quad\\forall j$$

Para Euler explícito $R(z)=1+z$ y $D$ es el disco de centro $-1$ y radio 1.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$A=\\begin{pmatrix}-7&-3\\\\6&2\\end{pmatrix}$ tiene autovalores $-4$ y $-1$, así que Euler necesita $h\\le\\tfrac12$: manda el autovalor más negativo.

- Con $h=0{,}6$ la solución aproximada oscila cada vez más.
- [Con $h=0{,}25$ y $y(0)=(1,-2)$](/herramientas/sistemas-stiff-y-estabilidad?y0=1+-2&h=0%2C25&fin=1) se obtiene $Y_4=(0{,}3164,\\,-0{,}6328)$.
- [Con Euler implícito](/herramientas/sistemas-stiff-y-estabilidad?metodo=am1) cualquier paso es estable.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para elegir el paso o el método en un problema rígido. Las regiones de los métodos multipaso están en [EDOs numéricas](/herramientas/ecuaciones-diferenciales-numericas).`,
  },
]
