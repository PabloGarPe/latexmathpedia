import type { ToolSection } from "../registry.ts"

export const uniqueFactorizationContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Trabaja en $\\mathbb{Z}[\\sqrt n]$ con $n<0$ (con $n=-1$, los enteros gaussianos). De un elemento $\\alpha$ dice si es **irreducible**, si es **primo** y cuáles son **todas sus factorizaciones** en irreducibles, salvo el orden y cambiar factores por asociados. Si $\\alpha$ no es primo, da un producto al que divide sin dividir a ninguno de los factores.

De dos elementos busca el **máximo común divisor** con la definición: un divisor común al que dividen todos los demás. En estos anillos puede no existir, y también puede existir sin que haya identidad de Bézout.`,
  },
  {
    title: "Cómo funciona",
    body: `**Irreducible: ¿se puede descomponer?** $\\alpha$, que no es cero ni unidad, es irreducible si en toda igualdad $\\alpha=\\beta\\gamma$ uno de los factores es una unidad. La norma $N(r+s\\sqrt n)=r^2+|n|s^2$ es multiplicativa y vale $1$ solo en las unidades, así que basta mirar los repartos $N(\\beta)\\,N(\\gamma)=N(\\alpha)$ con las dos normas mayores que $1$. Para cada uno se buscan los elementos con esa norma y se comprueba si alguno divide a $\\alpha$.

**Primo: si divide a un producto, ¿divide a un factor?** $\\alpha$ es primo si y solo si el ideal $(\\alpha)$ es primo. El cociente $\\mathbb{Z}[\\sqrt n]/(\\alpha)$ tiene $N(\\alpha)$ elementos, y si es dominio es un cuerpo finito. Eso deja dos casos: que $N(\\alpha)$ sea un número primo, o que $\\alpha$ sea asociado a un número primo $p$ y $X^2-n$ no tenga raíces módulo $p$.

**La relación entre los dos.** En un dominio de integridad, todo primo es irreducible. El recíproco vale en los DIP y en los DFU, pero no siempre.

**Cuándo es DFU.** Con $n=-1$ y $n=-2$ el anillo es euclídeo, y

$$\\text{cuerpo}\\Rightarrow\\text{DE}\\Rightarrow\\text{DIP}\\Rightarrow\\text{DFU}\\Rightarrow\\text{DI}.$$

Con $n\\le-3$ nunca lo es: ningún elemento tiene norma $2$, así que $2$ es irreducible, y divide a $(n+\\sqrt n)(n-\\sqrt n)=n^2-n$, que es par, sin dividir a los factores.

**El mcd y Bézout.** Si el ideal $(\\alpha,\\beta)$ es principal, su generador es un mcd y se escribe como $x\\alpha+y\\beta$. Se comprueba contando: $\\mathbb{Z}[\\sqrt n]/(\\alpha,\\beta)$ tendría que tener $N(\\operatorname{mcd})$ elementos. En un DFU el mcd siempre existe y sale de las factorizaciones, con el menor exponente de cada irreducible.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $\\mathbb{Z}[\\sqrt{-5}]$, $\\alpha=2+\\sqrt{-5}$ tiene norma $4+5=9$. Para descomponerlo harían falta dos factores de norma $3$, y $r^2+5s^2=3$ no tiene solución entera: $\\alpha$ es **irreducible**. Pero $\\alpha\\,\\overline\\alpha=9=3\\cdot3$, así que $\\alpha\\mid3\\cdot3$, y $\\alpha\\nmid3$ porque $\\dfrac{3}{\\alpha}=\\dfrac{6-3\\sqrt{-5}}{9}$ no está en el anillo. Luego **no es primo**, y $9$ tiene dos factorizaciones distintas:

$$9=3\\cdot3=(2+\\sqrt{-5})(2-\\sqrt{-5}).$$

**Sin mcd.** $6$ y $2+2\\sqrt{-5}$ tienen como divisores comunes a $2$ y a $1+\\sqrt{-5}$, y ninguno de los dos divide al otro ni hay un divisor común al que dividan ambos.

**Con mcd, pero sin Bézout.** Los únicos divisores comunes de $2$ y $1+\\sqrt{-5}$ son $\\pm1$, así que su mcd es $1$. Sin embargo, $1\\ne 2x+(1+\\sqrt{-5})y$ para todos $x,y$ del anillo, porque el ideal $(2,\\,1+\\sqrt{-5})$ no es el total.`,
  },
  {
    title: "Cuándo usarla",
    body: `En Álgebra 1, para los dominios de factorización única y para tener a mano ejemplos de que una implicación no se puede invertir. Con $n>0$ hay infinitas unidades y este método no sirve, por eso no se admite. Para dividir con resto, calcular normas o aplicar el algoritmo de Euclides está la herramienta de [enteros gaussianos y ℤ[√n]](/herramientas/anillos-zsqrtn-enteros-gaussianos), y para factorizar polinomios, la de [polinomios sobre ℚ y ℤ/pℤ](/herramientas/polinomios-sobre-q-y-zp).`,
  },
]
