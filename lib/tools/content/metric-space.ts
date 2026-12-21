import type { ToolSection } from "../registry.ts"

export const metricSpaceContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Tiene dos modos. En el primero dibuja la **bola**, la **esfera** y el **disco** de $\\mathbb{R}^2$ con la métrica usual, la de la suma, la del máximo o la discreta, dice qué puntos de un conjunto finito $A$ caen en cada sitio y calcula la **distancia** $d(x,A)$ y el **diámetro** de $A$. En el segundo recibe una **tabla de distancias** y comprueba los cuatro axiomas de una métrica, con el contraejemplo del que falle. Las comparaciones se hacen con fracciones exactas.`,
  },
  {
    title: "Cómo funciona",
    body: `Una **métrica** en $X$ es una aplicación $d:X\\times X\\to\\mathbb{R}$ que cumple:

- **D.1:** $d(x,y)\\ge 0$;
- **D.2:** $d(x,y)=0$ si y solo si $x=y$;
- **D.3:** $d(x,y)=d(y,x)$;
- **D.4:** $d(x,z)\\le d(x,y)+d(y,z)$ (desigualdad triangular).

Con centro $x$ y radio $\\varepsilon>0$ se definen la bola $B_d(x,\\varepsilon)$, con $d<\\varepsilon$; el disco $D_d(x,\\varepsilon)$, con $d\\le\\varepsilon$; y la esfera $S_d(x,\\varepsilon)$, con $d=\\varepsilon$. Además,
$$d(x,A)=\\inf_{a\\in A}d(x,a),\\qquad \\operatorname{diam}(A)=\\sup_{a,b\\in A}d(a,b),$$
que en un conjunto finito son un mínimo y un máximo.

La bola no tiene por qué ser redonda: es un círculo con la usual, un **cuadrado** con la del máximo y un **rombo** con la de la suma. Aun así las tres dan los mismos abiertos: son métricas **equivalentes**.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `¿Es $d(x,y)=|x-y|^2$ una métrica en $\\mathbb{R}$? Con los puntos $0$, $1$ y $2$ la tabla es
$$\\begin{pmatrix}0&1&4\\\\1&0&1\\\\4&1&0\\end{pmatrix}.$$
Cumple D.1, D.2 y D.3, pero $d(0,2)=4>1+1=d(0,1)+d(1,2)$: falla la **triangular** y no es una métrica.

Con la métrica **discreta** el disco no es la clausura de la bola. Para $\\varepsilon=1$, la bola $B(x,1)=\\{x\\}$ es un conjunto cerrado, mientras que el disco $D(x,1)$ es todo el espacio.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Topología**, para el tema de espacios métricos: ver bolas con métricas distintas, comprobar si una fórmula define una métrica y calcular distancias a conjuntos. Que la tabla de unos cuantos puntos cumpla los axiomas **no demuestra** que la fórmula sea una métrica en todo $X$; que falle en alguno sí demuestra que no lo es. Si buscas las normas $\\|\\cdot\\|_p$ y sus bolas unidad, están en la herramienta de normas vectoriales.`,
  },
]
