import type { ToolSection } from "../registry.ts"

export const polynomialRingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Trabaja con polinomios en $\\mathbb{Q}[x]$ y en $(\\mathbb{Z}/p\\mathbb{Z})[x]$, con $p$ primo, y todo con aritmética exacta. Tiene tres modos. La **división con resto** da $f=q\\,g+r$ con $\\deg r<\\deg g$ y el **mcd** por el algoritmo de Euclides, con la **identidad de Bézout** $u\\,f+v\\,g=\\gcd(f,g)$. El estudio de **raíces e irreducibilidad** busca las raíces, factoriza por fuerza bruta en $\\mathbb{F}_p[x]$ y decide la irreducibilidad en $\\mathbb{Q}[x]$ con las raíces racionales, el criterio de **Eisenstein** y la **reducción módulo $p$**. El **cuerpo $\\mathbb{F}_p[x]/(f)$** lista sus elementos y los inversos.`,
  },
  {
    title: "Cómo funciona",
    body: `**División y mcd.** Se divide el término de mayor grado de $f$ entre el de $g$ y se repite con lo que queda; sobre un cuerpo siempre se puede y el resultado es único. Euclides aplica $\\gcd(f,g)=\\gcd(g,r)$ hasta llegar a resto cero; el último resto no nulo, hecho mónico, es el mcd. Cada fila lleva sus coeficientes $s$ y $t$ con $r=s\\,f+t\\,g$.

**Raíces en $\\mathbb{Z}/p\\mathbb{Z}$.** Se sustituyen los $p$ valores; $a$ es raíz si y solo si $(x-a)\\mid f$, y la multiplicidad es cuántas veces divide. Con grado 2 o 3, $f$ es irreducible si y solo si no tiene raíces. Para grados mayores se prueban como divisores todos los mónicos de grado $1,2,\\dots,\\lfloor n/2\\rfloor$ de menor a mayor.

**Irreducibilidad en $\\mathbb{Q}[x]$.** Por el lema de Gauss basta estudiar la parte primitiva en $\\mathbb{Z}[x]$. Una raíz racional $a/b$ cumple $a\\mid c_0$ y $b\\mid c_n$. **Eisenstein:** si un primo $q$ divide a $c_0,\\dots,c_{n-1}$, no divide a $c_n$ y $q^2\\nmid c_0$, entonces $f$ es irreducible (también se prueba con $f(x+c)$). **Reducción:** si $p\\nmid c_n$ y $f \\bmod p$ es irreducible del mismo grado, $f$ lo es en $\\mathbb{Q}$.

**Cociente.** Los elementos de $\\mathbb{F}_p[x]/(f)$ son los restos de grado menor que $n=\\deg f$, en total $p^n$. $r$ tiene inverso si y solo si $\\gcd(r,f)=1$, y el anillo es un cuerpo si y solo si $f$ es irreducible.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Sobre $\\mathbb{Q}$, $f=x^4+x^3-2x-2$ y $g=x^2-1$. La división da $f=(x^2+x+1)\\,g+(-x-1)$, con resto de grado $1<2$. Como $-x-1=-(x+1)$ divide a $g=(x-1)(x+1)$, el último resto no nulo es $-x-1$ y, hecho mónico, $\\gcd(f,g)=x+1$. La identidad de Bézout sale de despejar el resto: $x+1=-f+(x^2+x+1)\\,g$.

Raíces e irreducibilidad: $x^4+1$ no tiene raíces racionales y Eisenstein no sirve directamente, pero $(x+1)^4+1=x^4+4x^3+6x^2+4x+2$ cumple Eisenstein con $q=2$, así que $x^4+1$ es **irreducible** en $\\mathbb{Q}[x]$. Sobre $\\mathbb{F}_2$ no: $x^4+1=(x+1)^4$.

Cuerpo cociente: $x^2+x+1$ es irreducible sobre $\\mathbb{F}_2$ (no se anula en $0$ ni en $1$), así que $\\mathbb{F}_2[x]/(x^2+x+1)$ es un cuerpo de $4$ elementos $\\{0,1,x,x+1\\}$ en el que $x\\cdot(x+1)=x^2+x=1$, luego $x^{-1}=x+1$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Álgebra** al estudiar los anillos de polinomios: comprobar divisiones y mcd, decidir si un polinomio es irreducible, construir cuerpos finitos como $\\mathbb{F}_p[x]/(f)$ y hallar los inversos de sus elementos. La factorización en $\\mathbb{F}_p[x]$ es por fuerza bruta, así que se limita a grados y primos pequeños, que es lo que piden los ejercicios.`,
  },
]
