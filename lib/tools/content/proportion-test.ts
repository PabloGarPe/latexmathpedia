import type { ToolSection } from "../registry.ts"

export const proportionTestContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Contrasta hipótesis sobre **proporciones**: una muestra frente a un valor $p_0$, o dos muestras independientes entre sí. Da el estadístico $z$, el p-valor, los valores críticos, la región de rechazo dibujada y la decisión.`,
  },
  {
    title: "Fórmulas",
    body: `Una proporción, $H_0:p=p_0$:

$$z=\\frac{\\hat p-p_0}{\\sqrt{p_0(1-p_0)/n}}$$

Dos proporciones, $H_0:p_1=p_2$, con la proporción combinada $\\hat p=\\frac{x_1+x_2}{n_1+n_2}$:

$$z=\\frac{\\hat p_1-\\hat p_2}{\\sqrt{\\hat p(1-\\hat p)\\left(\\frac1{n_1}+\\frac1{n_2}\\right)}}$$

En los dos casos $z$ se compara con la normal estándar.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En 100 lanzamientos de una moneda salen 60 caras. ¿Está trucada, con $\\alpha=0{,}05$?

$$H_0:p=0{,}5,\\qquad z=\\frac{0{,}6-0{,}5}{\\sqrt{0{,}25/100}}=2$$

El p-valor bilateral es $2\\,P(Z\\ge 2)=0{,}045500<0{,}05$: **se rechaza** $H_0$, por poco. Con $\\alpha=0{,}01$ no se rechazaría.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para porcentajes de éxito con muestras grandes (se suele pedir $np_0\\ge 5$ y $n(1-p_0)\\ge 5$): encuestas, tasas de defectos, pruebas A/B. Para estimar el valor en lugar de contrastarlo, usa el intervalo de confianza de la proporción.`,
  },
]
