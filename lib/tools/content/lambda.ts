import type { ToolSection } from "../registry.ts"

export const lambdaContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Reduce un término del **cálculo lambda sin tipos** paso a paso, marcando en cada término el **redex** que se contrae, y dice si llega a **forma normal**, si **entra en un bucle** (como $\\Omega$) o si parece no terminar. Se puede elegir el **orden normal** (el redex más externo y a la izquierda) o el **aplicativo** (el más interno y a la izquierda). Cuando una sustitución capturaría una variable libre, hace la **α-conversión** necesaria y la deja anotada.

También enseña las variables **libres y ligadas**, el **árbol sintáctico** y viene con una biblioteca de ejemplos: **numerales de Church**, **booleanos**, pares y el combinador $Y$.`,
  },
  {
    title: "Fórmulas",
    body: `Un término es una variable $x$, una abstracción $\\lambda x.M$ o una aplicación $M\\,N$. La aplicación asocia a la izquierda ($a\\,b\\,c=(a\\,b)\\,c$) y el cuerpo de una $\\lambda$ llega lo más a la derecha posible. La regla de reducción es la **β**:

$$(\\lambda x.M)\\,N\\;\\to_\\beta\\;M[x:=N]$$

donde $M[x:=N]$ sustituye las apariciones **libres** de $x$ en $M$ por $N$. Si $N$ tiene una variable libre $y$ y la sustitución pasa por una $\\lambda y$, esa $y$ se renombra antes (**α**-conversión: $\\lambda y.M=\\lambda y'.M[y:=y']$) para que no quede ligada por error.

Un término está en **forma normal** si no tiene redexes. Por el teorema de Church-Rosser, si tiene forma normal es única (salvo α); y el orden normal la encuentra siempre que existe.

Los **numerales de Church** son $\\bar n=\\lambda f\\,x.f^n x$. Los booleanos son $\\text{TRUE}=\\lambda x\\,y.x$ y $\\text{FALSE}=\\lambda x\\,y.y$, y la recursión sale del combinador

$$Y=\\lambda f.(\\lambda x.f\\,(x\\,x))\\,(\\lambda x.f\\,(x\\,x)).$$

Se escribe \`λ\` o \`\\\`. Las variables son una letra (con cifras o apóstrofos: \`x1\`, \`x'\`), así que \`xy\` son dos variables. Las constantes empiezan por mayúscula y los números son numerales.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `\`PLUS 2 3\` en orden normal: tras expandir \`PLUS\` $=\\lambda m\\,n\\,f\\,x.m\\,f\\,(n\\,f\\,x)$ y sustituir $m:=2$ y $n:=3$ se llega a $\\lambda f\\,x.f\\,(f\\,(f\\,(f\\,(f\\,x))))$, el numeral $5$.

Un caso con **α-conversión**: $(\\lambda x\\,y.x)\\,y$. Sustituir $x:=y$ en $\\lambda y.x$ capturaría la $y$ libre, así que primero se renombra $\\lambda y.x=\\lambda y'.x$ y el resultado es $\\lambda y'.y$.

El orden importa: $K\\,I\\,\\Omega$, con $K=\\lambda x\\,y.x$, $I=\\lambda x.x$ y $\\Omega=(\\lambda x.x\\,x)(\\lambda x.x\\,x)$, termina en $I$ en orden normal (descarta $\\Omega$ sin tocarlo) pero **no termina** en orden aplicativo, que insiste en reducir antes el argumento $\\Omega$, que se reproduce a sí mismo. Por eso el factorial con $Y$ solo funciona en orden normal.

Cuando el mismo término reaparece, la herramienta lo detecta y lo llama **bucle**. Si crece sin repetirse, solo puede cortar al llegar al máximo de pasos o de tamaño, y eso no prueba que no termine: la terminación es indecidible.`,
  },
]
