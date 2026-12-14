import type { ToolSection } from "../registry.ts"

export const firstOrderContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Ayuda con las **ecuaciones diferenciales de primer orden** de la guía de resolución. Eliges la familia y la herramienta hace las comprobaciones y el cambio de variable:

- **Variables separadas**: comprueba si $f(x,y)=g(x)h(y)$ y separa los factores.
- **Homogénea**: comprueba que $f(\\lambda x,\\lambda y)=f(x,y)$ y aplica $y=ux$.
- **Exacta**: deriva $M_y$ y $N_x$ y, si no coinciden, busca un **factor integrante** $\\mu(x)$ o $\\mu(y)$. Puede comprobar el factor y la función potencial que propongas.
- **Lineal**: da el factor integrante $\\mu=e^{\\int p}$.
- **Bernoulli**: aplica $z=y^{1-n}$ y escribe la lineal resultante.
- **Riccati**: comprueba la solución particular $y_1$ y aplica $y=y_1+1/z$.

No calcula primitivas: esa parte es tuya. Dibuja el **campo de direcciones** con una familia de soluciones numéricas.`,
  },
  {
    title: "Fórmulas",
    body: `$M\\,dx+N\\,dy=0$ es exacta si $\\dfrac{\\partial M}{\\partial y}=\\dfrac{\\partial N}{\\partial x}$. Si no lo es, hay un factor integrante:

- de $x$ si $\\dfrac{M_y-N_x}{N}$ solo depende de $x$, y entonces $\\mu(x)=e^{\\int\\frac{M_y-N_x}{N}dx}$;
- de $y$ si $\\dfrac{N_x-M_y}{M}$ solo depende de $y$.

Lineal: $y'+p(x)y=q(x)$, con $\\mu=e^{\\int p\\,dx}$ y $(\\mu y)'=\\mu q$.

Bernoulli: $y'+py=qy^n$, con $z=y^{1-n}$ queda $z'+(1-n)pz=(1-n)q$.

Riccati: $y'=ay^2+by+c$ con una solución $y_1$, con $y=y_1+\\tfrac1z$ queda $z'=-(b+2ay_1)z-a$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$(3xy+y^2)\\,dx+(x^2+xy)\\,dy=0$. Aquí $M_y=3x+2y$ y $N_x=2x+y$, así que no es exacta. Pero

$$\\frac{M_y-N_x}{N}=\\frac{x+y}{x(x+y)}=\\frac1x$$

solo depende de $x$: $\\mu=e^{\\int dx/x}=x$. Multiplicada por $x$, la ecuación es exacta con potencial $F=x^3y+\\tfrac12x^2y^2$, y la solución general es $x^3y+\\tfrac12x^2y^2=C$. Escribe $\\mu$ y $F$ en los campos opcionales para comprobarlo.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para saber de qué familia es una ecuación antes de resolverla y no equivocarse en el cambio, y para comprobar un factor integrante o una función potencial. Las comprobaciones que dependen de simplificar, como «depende solo de $x$» o «es homogénea», se hacen en 49 puntos de la ventana. Si la expresión no está definida en la mayoría de ellos, cambia la ventana. Para resolver numéricamente un problema concreto, mira [EDOs numéricas](/herramientas/ecuaciones-diferenciales-numericas).`,
  },
]
