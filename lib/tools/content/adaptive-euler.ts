import type { ToolSection } from "../registry.ts"

export const adaptiveEulerContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve $y'=f(t,y)$ con el método de Euler eligiendo en cada instante el **paso más largo** cuyo error local estimado no supere la tolerancia.`,
  },
  {
    title: "Fórmulas",
    body: `El estimador del error local solo usa la solución aproximada:

$$\\tilde\\varepsilon(t_n,h,y_n)=\\frac h2\\big(f(t_n+h,\\,y_n+hf(t_n,y_n))-f(t_n,y_n)\\big)$$

Como el error local es proporcional a $h^2$, el paso que da justo la tolerancia es

$$\\tilde h\\simeq c\\,h\\sqrt{\\frac{\\mathrm{TOL}}{\\lVert\\tilde\\varepsilon\\rVert}},\\qquad c\\in(0,1)$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$y'=-20(y-\\cos t)$, $y(0)=0$ en $[0,3]$ cambia muy deprisa al principio y despacio después. Con $\\mathrm{TOL}=0{,}01$ salen 45 pasos aceptados y el error máximo es unas veinte veces menor que con 45 pasos iguales.

- [Con tolerancia 0,001](/herramientas/euler-de-paso-variable?tol=0%2C001) hacen falta unas dos veces y media más.
- [$y'=y^2$ cerca de la explosión](/herramientas/euler-de-paso-variable?f=y%5E2&y0=1&fin=0%2C9) muestra el límite del método: cada paso cumple la tolerancia, pero el error global se amplifica.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando la solución cambia muy deprisa en unas zonas y despacio en otras. Para estudiar el error con paso constante, usa [error del método de Euler](/herramientas/error-del-metodo-de-euler).`,
  },
]
