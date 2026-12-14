import type { ToolSection } from "../registry.ts"

export const quadratureMethodContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Muestra cómo de cada **regla de cuadratura** sale un **método numérico** para el problema de valor inicial: dibuja el integrando $f(s,y(s))$ en un paso, el área que toma la regla y el valor que resulta.`,
  },
  {
    title: "Fórmulas",
    body: `Integrando $y'=f(t,y)$ entre $t_n$ y $t_{n+1}=t_n+h$:

$$y(t_{n+1})=y(t_n)+\\int_{t_n}^{t_{n+1}}f(s,y(s))\\,ds$$

- Rectángulo a la izquierda: **Euler explícito**, $y_{n+1}=y_n+hf(t_n,y_n)$.
- Rectángulo a la derecha: **Euler implícito**, $y_{n+1}=y_n+hf(t_{n+1},y_{n+1})$.
- Punto medio y trapecio: métodos implícitos de orden 2.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$y'=t-y$, $y(0)=1$, con $h=0{,}5$: Euler explícito da $0{,}5$; el implícito, $0{,}8333$; el trapecio, $0{,}7$. El valor exacto es $0{,}7131$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para el principio del Tema 1 y la formulación integral del Tema 2: ver de dónde salen los primeros métodos y por qué unos son implícitos. Para resolver en un intervalo y ver su estabilidad, usa [EDOs numéricas](/herramientas/ecuaciones-diferenciales-numericas).`,
  },
]
