import type { ToolSection } from "../registry.ts"

export const functionSequenceContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Para una sucesión de funciones $f_n(x)$ en un intervalo estima el **límite puntual**, calcula la **norma del supremo** $\\|f_n-f\\|_\\infty$ para varios $n$ y decide si la convergencia es **uniforme**. En el otro modo, calcula los **polinomios de Bernstein** de una función continua y su error.`,
  },
  {
    title: "Teoría",
    body: `$f_n\\to f$ **puntualmente** si $f_n(x)\\to f(x)$ para cada $x$, y **uniformemente** si $\\|f_n-f\\|_\\infty=\\sup_x|f_n(x)-f(x)|\\to0$. La convergencia uniforme implica la puntual, conserva la continuidad y la integrabilidad, y es la convergencia en la norma de $\\mathcal C([a,b])$ (que es un espacio de Banach). Si las $f_n$ son continuas y $f$ no lo es, la convergencia **no** es uniforme. El **teorema de Weierstrass** dice que todo función continua en $[a,b]$ es límite uniforme de polinomios; en $[0,1]$ lo son los de Bernstein $B_nf(x)=\\sum_{k=0}^n f(k/n)\\binom nk x^k(1-x)^{n-k}$.

Las normas se estiman en una malla fina y cerca de los extremos.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$f_n(x)=x^n$ en $[0,1]$ converge puntualmente a $0$ para $x<1$ y a $1$ en $x=1$: el límite es discontinuo y $\\|f_n-f\\|_\\infty$ no baja de $1$, así que no es uniforme. En $[0,\\tfrac12]$ sí: $\\|f_n\\|_\\infty=2^{-n}\\to0$. Para $n\\,x\\,e^{-nx}$ el máximo es $e^{-1}$ en $x=1/n$ para todo $n$: converge a $0$ puntualmente, pero no uniformemente.`,
  },
]
