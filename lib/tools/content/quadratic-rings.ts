import type { ToolSection } from "../registry.ts"

export const quadraticRingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Trabaja en el anillo $\\mathbb{Z}[\\sqrt n]=\\{r+s\\sqrt n: r,s\\in\\mathbb{Z}\\}\\le\\mathbb{C}$ para cualquier entero $n$ que no sea un cuadrado perfecto; con $n=-1$ son los **enteros gaussianos** $\\mathbb{Z}[i]$. Dados $\\alpha$ y $\\beta$ calcula la suma, el producto, el conjugado, la **norma** $N(r+s\\sqrt n)=r^2-ns^2$, las potencias, si $\\alpha$ es una **unidad** (y su inverso), si $\\alpha\\mid\\beta$ y el cociente. En los anillos euclídeos ($n=-2,-1,2,3$) hace la **división con resto** y el **mcd por Euclides** con la tabla de pasos, y con $n>0$ da la **unidad fundamental** (la ecuación de Pell).`,
  },
  {
    title: "Cómo funciona",
    body: `**Producto y norma.** $(r+s\\sqrt n)(r'+s'\\sqrt n)=(rr'+ss'n)+(rs'+r's)\\sqrt n$, y como $(\\sqrt n)^2=n\\in\\mathbb{Z}$ el resultado vuelve a estar en el anillo. La norma es $\\alpha\\bar\\alpha=r^2-ns^2$ y es **multiplicativa**: $N(\\alpha\\beta)=N(\\alpha)N(\\beta)$.

**Unidades.** $\\alpha$ es invertible en $\\mathbb{Z}[\\sqrt n]$ si y solo si $N(\\alpha)=\\pm1$, y entonces $\\alpha^{-1}=\\pm\\bar\\alpha$. Con $n<0$ solo hay $\\pm1$ (y $\\pm i$ si $n=-1$); con $n>0$ hay infinitas, $\\pm\\varepsilon^k$, y $\\varepsilon$ es la menor solución de $r^2-ns^2=\\pm1$, que se halla entre los convergentes de la fracción continua de $\\sqrt n$.

**Divisibilidad.** $\\dfrac{\\beta}{\\alpha}=\\dfrac{\\beta\\bar\\alpha}{N(\\alpha)}$: $\\alpha\\mid\\beta$ si y solo si los dos coeficientes de $\\beta\\bar\\alpha$ son múltiplos de $N(\\alpha)$.

**Euclides.** Para $n\\in\\{-2,-1,2,3\\}$ se toma como cociente el entero más cercano a cada coordenada de $\\beta/\\alpha$ y el resto cumple $|N(\\text{resto})|<|N(\\alpha)|$. El último resto no nulo es un mcd, definido **salvo asociados** (unidades), y deshaciendo los pasos se escribe como $x\\beta+y\\alpha$ (**Bézout**). Con $n=-1$ y $n=-2$ se dibuja la primera división: los elementos del anillo son una red del plano, $\\beta/\\alpha$ cae entre ellos y siempre hay uno a distancia menor que $1$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $\\mathbb{Z}[i]$ con $\\alpha=3+4i$ y $\\beta=5$: $N(\\alpha)=25$ y $N(\\beta)=25$. El cociente exacto sería $\\dfrac{5(3-4i)}{25}=\\dfrac{3-4i}{5}$, que **no** está en $\\mathbb{Z}[i]$, así que $\\alpha\\nmid\\beta$. Euclides da $5=(1-i)(3+4i)+(-2-i)$, con resto de norma $5<25$, y $3+4i=(-2-i)(-2-i)$ con resto $0$: $\\gcd(5,\\,3+4i)\\sim 2+i$, de norma $5$. En efecto $3+4i=(2+i)^2$ y $5=(2+i)(2-i)$.

En $\\mathbb{Z}[\\sqrt3]$, $2+\\sqrt3$ es una unidad: $N=4-3=1$ e inversa $2-\\sqrt3$. Y en $\\mathbb{Z}[\\sqrt{-5}]$, $N(r+s\\sqrt{-5})=r^2+5s^2$ vale $1$ solo para $\\pm1$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En Álgebra 1, para los ejemplos de subanillos de $\\mathbb{C}$ ($\\mathbb{Z}[i]$ es un dominio que no es cuerpo, mientras $\\mathbb{Q}[i]$ sí lo es) y como banco de pruebas de las unidades y de la divisibilidad que vienen con los dominios euclídeos y factoriales. Para los cuaterniones o los anillos $\\mathbb{Z}/n\\mathbb{Z}$ hay herramientas propias, y también para ver qué elementos son [irreducibles o primos](/herramientas/irreducibles-primos-y-factorizacion-unica) y si la factorización es única.`,
  },
]
