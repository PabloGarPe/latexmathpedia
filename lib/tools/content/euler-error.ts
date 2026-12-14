import type { ToolSection } from "../registry.ts"

export const eulerErrorContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Aplica el método de Euler a $y'=f(t,y)$ y mide su **error global** $e_n=y(t_n)-y_n$, el **error local** de cada paso y el **orden** que se observa al dividir el paso por dos.`,
  },
  {
    title: "Fórmulas",
    body: `$$y_{n+1}=y_n+h\\,f(t_n,y_n),\\qquad \\varepsilon(t_n,h;y)=y(t_n+h)-y(t_n)-h\\,f(t_n,y(t_n))$$

Si $f$ es lipschitziana en $y$ con constante $L$, el método es estable y

$$\\max_n\\lVert e_n\\rVert\\le e^{LT}\\Big(\\lVert e_0\\rVert+\\sum_n\\lVert\\varepsilon(t_n,h;y)\\rVert\\Big)$$

El error local es aproximadamente $\\tfrac{h^2}{2}y''(t_n)$ y se puede estimar sin conocer la solución con $\\tfrac h2\\big(f(t_n+h,y_n+hf_n)-f_n\\big)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `- $y'=1+t^2$, $y(0)=0$ en $[0,1]$: el error máximo es exactamente $\\tfrac h2-\\tfrac{h^2}{6}$, así que el orden es 1.
- [$y'=\\sqrt y$](/herramientas/error-del-metodo-de-euler?f=sqrt%28y%29&y0=1&n=8): cada error local vale $h^2/4$ y su suma, $h/4$.
- [Con una perturbación $\\delta$ por paso](/herramientas/error-del-metodo-de-euler?delta=0%2C001&n=100) el error deja de bajar al reducir $h$: se acumula del orden de $N\\delta$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar numéricamente la consistencia, la estabilidad y el orden. Si quieres que el paso se ajuste solo, usa [Euler de paso variable](/herramientas/euler-de-paso-variable).`,
  },
]
