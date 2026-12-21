import type { ToolSection } from "../registry.ts"

export const doubleIntegralContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula $\\iint_M f(x,y)\\,dx\\,dy$ en tres tipos de recinto: entre dos curvas $y=g_1(x)$ e $y=g_2(x)$, entre dos curvas $x=g_1(y)$ y $x=g_2(y)$, o en coordenadas polares (o elípticas, con dos semiejes). Integra en los **dos órdenes**, da los límites de cada sección para cambiar el orden, calcula $\\iint|f|$ para saber si vale Fubini y dibuja el recinto.`,
  },
  {
    title: "Cómo funciona",
    body: `Para cada $x$ fijo, la sección de $M$ es $E_x=\\{y:(x,y)\\in M\\}$, y
$$\\iint_M f=\\int\\left(\\int_{E_x}f(x,y)\\,dy\\right)dx.$$

- **Tonelli**: si $f\\ge 0$ es medible, las dos integrales reiteradas coinciden siempre, aunque valgan $\\infty$.
- **Fubini**: si $f\\in L_1(M)$, es decir, $\\iint_M|f|<\\infty$, también coinciden y son finitas.

En la práctica se usa Tonelli con $|f|$ para comprobar la hipótesis de Fubini. Con el cambio $x=a\\rho\\cos\\theta$, $y=b\\rho\\operatorname{sen}\\theta$ aparece el jacobiano, $dx\\,dy=ab\\,\\rho\\,d\\rho\\,d\\theta$.

Las integrales se aproximan con una cuadratura que admite singularidades en los extremos y se avisa si no se estabilizan.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sea $f(x,y)=e^{x/y}$ en $M=\\{0\\le y\\le 1,\\ 0\\le x\\le y^2\\}$. Integrando primero en $y$ no hay primitiva elemental. Primero en $x$ sí:
$$\\int_0^1\\left(\\int_0^{y^2}e^{x/y}\\,dx\\right)dy=\\int_0^1 y\\,(e^y-1)\\,dy=1-\\tfrac12=\\tfrac12.$$
Se puede elegir el orden porque $f>0$ y vale Tonelli.

Con $f(x,y)=\\dfrac{x^2-y^2}{(x^2+y^2)^2}$ en $[0,1]^2$ pasa lo contrario: primero en $y$ da $\\tfrac\\pi4$ y primero en $x$ da $-\\tfrac\\pi4$. No contradice a Fubini, porque $\\iint|f|=\\infty$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Análisis III** y en cualquier asignatura con integrales múltiples, para comprobar un resultado, ver el recinto o encontrar los límites del otro orden. Antes de intercambiar, mira el signo de $f$: si cambia, hay que comprobar que $\\iint|f|$ es finita. En polares, el error típico es olvidar el factor $\\rho$.`,
  },
]
