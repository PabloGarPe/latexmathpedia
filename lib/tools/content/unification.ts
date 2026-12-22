import type { ToolSection } from "../registry.ts"

export const unificationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula el **unificador más general** (umg) de varias expresiones de la lógica de predicados, con el desarrollo del algoritmo de unificación, y la **composición de dos sustituciones** $\\sigma_1\\sigma_2$. La unificación es lo que permite aplicar la resolución general: particulariza lo mínimo para que dos literales sean idénticos.

Las variables van en mayúscula ($X$, $Y$) y las constantes, funciones y predicados en minúscula: \`p(X, f(b), a)\`.`,
  },
  {
    title: "Cómo funciona",
    body: `Se parte de $\\mu_0=\\{\\}$. En cada paso se aplica $\\mu_i$ al conjunto $T$ y se busca el **conjunto de desacuerdos** $D(T\\mu_i)$: los subtérminos que difieren en la primera posición (de izquierda a derecha) donde las expresiones no coinciden. Si en $D$ hay dos símbolos de función distintos, o una variable $x$ y un término que la contiene ($x$ y $f(x)$), **no es unificable**. Si no, se toma una variable $x$ y un término $t$ de $D$, se forma $\\delta=\\{x/t\\}$ y se pasa a $\\mu_{i+1}=\\mu_i\\delta$. Se para cuando todas las expresiones son idénticas, y $\\mu_i$ es el umg.

**Composición.** $\\sigma_1\\sigma_2$ se obtiene aplicando $\\sigma_2$ a los términos de $\\sigma_1$ y añadiendo los pares de $\\sigma_2$ cuya variable **no** está en $\\sigma_1$ (los pares $X/X$ se quitan). Cumple $E(\\sigma_1\\sigma_2)=(E\\sigma_1)\\sigma_2$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $p(X,a,f(g(Y)))$ y $p(f(Z),Z,f(U))$: el primer desacuerdo es $\\{X,f(Z)\\}$, luego $\\mu_1=\\{X/f(Z)\\}$; después $\\{a,Z\\}$ da $\\mu_2=\\{X/f(a),Z/a\\}$; y por último $\\{g(Y),U\\}$ da $\\mu_3=\\{X/f(a),Z/a,U/g(Y)\\}$, que hace idénticas las dos: ese es el umg.

Con $p(X,Y)$ y $p(Y,f(X))$ falla: tras $X/Y$ queda el desacuerdo $\\{Y,f(Y)\\}$. Si renombras las variables de una de las dos ($Y_1$, $X_1$) sí se unifican, y por eso la resolución renombra las cláusulas antes de unificar.

Para la composición, $\\sigma_1=\\{Z/g(X,Y)\\}$ y $\\sigma_2=\\{X/a,Y/b,W/c,Z/d\\}$ dan $\\{Z/g(a,b),X/a,Y/b,W/c\\}$: el par $Z/d$ se descarta porque $Z$ ya está en $\\sigma_1$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar a mano los ejercicios de resolución general en Computabilidad: calcular el umg de dos literales, ver por qué un par no unifica y verificar una composición de sustituciones. Si necesitas el proceso completo con cuantificadores y cláusulas, usa la herramienta de forma de Skolem y resolución general.`,
  },
]
