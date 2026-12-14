import type { ToolSection } from "../registry.ts"

export const rootsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve **ecuaciones $f(x)=0$ de forma numérica** y te enseña cómo: la tabla de todas las iteraciones, la gráfica de $f$ con las aproximaciones marcadas y los pasos. Tienes cinco métodos:

- **Bisección**: parte en dos un intervalo $[a,b]$ donde $f$ cambia de signo. Siempre converge, pero despacio.
- **Falsa posición** (regula falsi): como la bisección, pero usa el punto donde la cuerda corta el eje X.
- **Newton-Raphson**: usa la tangente. Muy rápido cerca de la raíz, pero necesita un buen punto inicial y que $f'\\ne 0$.
- **Secante**: como Newton, sin necesitar la derivada (usa dos puntos).
- **Punto fijo**: itera $x_{n+1}=g(x_n)$ para resolver $x=g(x)$; es el esquema más simple, y mostrar $|g'|$ en cada paso te dice si va a converger.

Escribe la función como la escribirías a mano: \`x^3 - 2x - 5\`, \`cos(x) - x\`, \`e^x - 3\`, \`ln(x) + x\`, con \`pi\` y \`e\` como constantes. Newton usa la **derivada exacta** (derivación automática), no una aproximación.`,
  },
  {
    title: "Fórmulas",
    body: `**Bisección.** Con $c_n=\\dfrac{a_n+b_n}{2}$, se conserva el tramo donde $f$ cambia de signo. El error cumple $|c_n-r|\\le\\dfrac{b_0-a_0}{2^{n}}$, así que para una tolerancia $\\varepsilon$ bastan $n>\\log_2\\dfrac{b_0-a_0}{\\varepsilon}$ iteraciones. Exige $f(a)\\,f(b)<0$ (teorema de Bolzano).

**Falsa posición.** $c_n=\\dfrac{a_n f(b_n)-b_n f(a_n)}{f(b_n)-f(a_n)}$.

**Newton-Raphson.** $x_{n+1}=x_n-\\dfrac{f(x_n)}{f'(x_n)}$. Si la raíz es simple, el error se eleva aproximadamente al cuadrado en cada paso (convergencia cuadrática).

**Secante.** $x_{n+1}=x_n-f(x_n)\\,\\dfrac{x_n-x_{n-1}}{f(x_n)-f(x_{n-1})}$, con orden de convergencia $\\approx 1{,}618$.

**Punto fijo.** $x_{n+1}=g(x_n)$. Si $g$ es continua y $|g'(x)|\\le k<1$ en un entorno del punto fijo $p$, la iteración converge a $p$ desde cualquier punto de ese entorno y el error se reduce como $|x_n-p|\\le k^{n}|x_0-p|$ (convergencia lineal; cuanto más cerca de 0 esté $|g'(p)|$, más rápido). Si $|g'(p)|>1$ se aleja, y para $|g'(p)|=0$ es de orden 2, como Newton. Una ecuación $f(x)=0$ se puede despejar en varios $g$ distintos: unos convergen y otros no.

El método se detiene cuando el error estimado ($\\tfrac{b_n-a_n}{2}$ en la bisección, $|x_{n+1}-x_n|$ en los demás) baja de la **tolerancia**, o al llegar al máximo de iteraciones.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Calcular $\\sqrt2$ resolviendo $x^2-2=0$.

**Bisección en $[1,2]$** ($f(1)=-1<0<f(2)=2$): $c_1=1{,}5$ con $f(c_1)=0{,}25>0$, así que la raíz está en $[1;1{,}5]$; $c_2=1{,}25$ con $f=-0{,}4375<0$, luego en $[1{,}25;1{,}5]$; $c_3=1{,}375$… Con tolerancia $10^{-6}$ hacen falta $n>\\log_2(10^{6})=19{,}9$, es decir **20 iteraciones**, y se obtiene $1{,}4142141$.

**Newton con $x_0=1$** ($f'(x)=2x$): $x_1=1-\\dfrac{-1}{2}=1{,}5$, $x_2=1{,}5-\\dfrac{0{,}25}{3}=1{,}416667$, $x_3=1{,}4142157$… y en **5 iteraciones** llega a $1{,}41421356237$ (los dígitos correctos casi se duplican en cada paso). La **secante** con $x_0=1$, $x_1=2$ necesita 6 y la falsa posición 9.`,
  },
  {
    title: "Aceleración y orden de convergencia",
    body: `**Aitken** acelera una sucesión de convergencia lineal y **Steffensen** vuelve a iterar desde el término acelerado, con orden 2 sin usar derivadas:

$$\\hat x_n=x_n-\\frac{(x_{n+1}-x_n)^2}{x_{n+2}-2x_{n+1}+x_n}$$

El orden se estima con $e_k=|x_k-x^*|$: $p\\approx\\dfrac{\\log(e_{k+1}/e_k)}{\\log(e_k/e_{k-1})}$, y la constante asintótica es $C\\approx e_{k+1}/e_k^p$. Con $g(x)=\\cos x$ y $x_0=1$, Steffensen da $0{,}728010$, $0{,}739067$ y $0{,}739085$.`,
  },
  {
    title: "Cuándo falla cada método",
    body: `**Punto fijo** diverge si $|g'|\\ge1$ cerca de la solución: para $x=x^2$, con $x_0=2$ se escapa a infinito (la herramienta lo detecta). Y si $g$ se sale del dominio (un logaritmo de un número negativo, por ejemplo), la iteración se para.

**Bisección y falsa posición** no arrancan si $f(a)$ y $f(b)$ tienen el mismo signo (puede haber raíz, o dos, pero no se puede asegurar) ni encuentran raíces donde $f$ toca el eje sin cruzarlo, como en $(x-1)^2$. **Newton** falla si en algún paso $f'(x_n)=0$ (tangente horizontal) y puede alejarse de la raíz si el punto inicial es malo: con $\\arctan x$ y $x_0=2$ oscila cada vez más lejos. En una **raíz múltiple** converge, pero solo linealmente. La **secante** falla si dos aproximaciones consecutivas dan el mismo valor de $f$.

Si no sabes por dónde empezar, mira la gráfica: busca dónde cruza el eje X y toma ahí el intervalo o el punto inicial. Un valor muy pequeño de $|f(x)|$ no garantiza que $x$ esté cerca de la raíz si $f$ es muy plana; por eso la herramienta muestra también el error de la iteración.`,
  },
]
