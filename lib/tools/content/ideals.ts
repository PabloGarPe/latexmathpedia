import type { ToolSection } from "../registry.ts"

export const idealsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Con los generadores de dos ideales $I$ y $J$ de $\\mathbb{Z}$, de $\\mathbb{Q}[X]$ o de $\\mathbb{F}_p[X]$ calcula el generador de cada uno (todo ideal es principal: es el mcd) y de $I+J$, $I\\cap J$, $IJ$, $(I:J)$, $(J:I)$ y los **radicales** $\\sqrt I$ y $\\sqrt J$. Dice si uno contiene al otro, si son **comaximales** (con la identidad de Bézout), si un elemento $x$ pertenece a $I$ o a $J$, y de cada ideal si es **primo** o **maximal** y cuántos elementos tiene el cociente.`,
  },
  {
    title: "Cómo funciona",
    body: `**La proposición de los apuntes.** En $A=\\mathbb{Z}$ o $A=K[X]$, para $I=(a)$ y $J=(b)$:

$$(a)+(b)=(\\operatorname{mcd}(a,b)),\\qquad (a)\\cap(b)=(\\operatorname{mcm}(a,b)),\\qquad (a)(b)=(ab).$$

Los generadores se toman **salvo asociados** (positivos en $\\mathbb{Z}$, mónicos en $K[X]$): $(a)=(b)$ si y solo si se dividen mutuamente.

**Cociente de ideales.** $(I:J)=\\{x: xJ\\subseteq I\\}=\\Big(\\dfrac{a}{\\operatorname{mcd}(a,b)}\\Big)$ y $(a)\\subseteq(b)$ si y solo si $b\\mid a$.

**Radical.** $\\sqrt{(a)}$ es el ideal del producto de los irreducibles distintos de $a$: $\\operatorname{rad}(n)$ en $\\mathbb{Z}$, $f/\\operatorname{mcd}(f,f')$ en $\\mathbb{Q}[X]$ y el producto de los factores distintos en $\\mathbb{F}_p[X]$.

**Comaximales.** $I+J=A$ si y solo si $\\operatorname{mcd}(a,b)$ es una unidad, y entonces $ua+vb=1$: es la hipótesis del teorema chino de los restos, que da $A/(IJ)\\cong A/I\\times A/J$.

**Primo y maximal.** En un dominio de ideales principales, $(g)\\neq0$ es primo si y solo si es maximal si y solo si $g$ es irreducible; $(0)$ es primo pero no maximal, y $(1)$ no es propio.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $\\mathbb{Z}$ con $I=(12,18)$ y $J=(20)$: $I=(\\operatorname{mcd}(12,18))=(6)$ y $J=(20)$. Entonces $I+J=(2)$ (mcd), $I\\cap J=(60)$ (mcm), $IJ=(120)$, $(I:J)=(6/2)=(3)$ y $(J:I)=(20/2)=(10)$. Los radicales son $\\sqrt I=(6)$ y $\\sqrt J=(10)$.

Como $2=(-3)\\cdot6+1\\cdot20$, no hay comaximales: $\\operatorname{mcd}=2\\neq1$. En cambio $(8)$ y $(15)$ sí lo son: $2\\cdot8-1\\cdot15=1$. Y $(7)$ es primo y maximal ($\\mathbb{Z}/7\\mathbb{Z}$ es un cuerpo), mientras $(12)$ no es ni lo uno ni lo otro.

En $\\mathbb{Q}[X]$, $(x^2-1)+(x^2+2x+1)=(x+1)$, la intersección es $(x^3+x^2-x-1)$ y $(x^2-1)(x^2+2x+1)$ genera el producto.`,
  },
  {
    title: "Cuándo usarla",
    body: `En Álgebra 1, para los ejercicios de operaciones con ideales en $\\mathbb{Z}$ y $K[X]$, de ideales comaximales y primos o maximales, y para preparar el teorema chino. Para los ideales del anillo $\\mathbb{Z}/n\\mathbb{Z}$ está la herramienta de ese anillo, y para el cociente $\\mathbb{F}_p[X]/(f)$ la de polinomios.`,
  },
]
