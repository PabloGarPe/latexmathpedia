import type { ToolSection } from "../registry.ts"

export const cyclicCodeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Factoriza $X^n-1$ sobre $\\mathbb{F}_q$ y, eligiendo unos cuantos de sus factores, construye el código cíclico que generan: sus parámetros, el polinomio de control $h$, el generador del dual, las matrices $G$ y $H$, el conjunto de **ceros** y la **cota BCH**. También codifica una información de las dos formas habituales.

La longitud tiene que ser prima con $q$.`,
  },
  {
    title: "Cómo funciona",
    body: `La palabra $(y_0,\\dots,y_{n-1})$ se identifica con $y_0+y_1X+\\dots+y_{n-1}X^{n-1}$. Girarla es multiplicar por $X$ módulo $X^n-1$, así que los códigos cíclicos son los **ideales** de $\\mathbb{F}_q[X]/(X^n-1)$, y cada uno tiene un único generador mónico $g$ que divide a $X^n-1$. La dimensión es $k=n-\\operatorname{gr}(g)$.

**Factores.** Sea $\\xi$ una raíz $n$-ésima primitiva de la unidad. Las raíces de cada factor irreducible son $\\xi^j$ con $j$ en una **clase ciclotómica** $\\{j,jq,jq^2,\\dots\\}$ módulo $n$.

**Control.** Con $h=(X^n-1)/g$, las filas de $H$ son los coeficientes de $h$ al revés, y el dual lo genera el recíproco de $h$.

**Cota BCH.** Si entre los ceros de $g$ hay $\\delta-1$ exponentes seguidos, entonces $d\\ge\\delta$.

**Codificación sistemática.** $c=X^{n-k}i(X)-\\big(X^{n-k}i(X)\\bmod g\\big)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sobre $\\mathbb{F}_2$, $X^7-1=(1+X)(1+X+X^3)(1+X^2+X^3)$, así que hay $2^3=8$ códigos cíclicos de longitud 7.

Con $g=1+X+X^3$ la dimensión es 4 y los ceros son $\\{1,2,4\\}$. Como 1 y 2 son seguidos, $d\\ge3$: es el código de Hamming $\\mathcal{H}_2(3)$ en forma cíclica. Su polinomio de control es $h=1+X+X^2+X^4$.

**Codificar** 1011, que es $1+X^2+X^3$: $X^3i(X)=X^3+X^5+X^6$, que da resto 1 al dividir entre $g$. La palabra es $1+X^3+X^5+X^6$, es decir, 1001011, con la información al final.

Los códigos de Golay también son cíclicos: $\\mathcal{G}_{23}$ lo genera $1+X+X^5+X^6+X^7+X^9+X^{11}$.`,
  },
]
