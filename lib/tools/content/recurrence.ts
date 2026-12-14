import type { ToolSection } from "../registry.ts"

export const recurrenceContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve recurrencias de **divide y vencerás** de la forma $T(n)=a\\,T(n/b)+f(n)$, con $f(n)=n^k\\log^p n$, aplicando el **teorema maestro**, y dibuja su **árbol de recursión** con el coste de cada nivel. Te dice en qué **caso** del teorema estás, el orden de $T(n)$ en notación $\\Theta$ y qué parte del árbol domina (las hojas, la raíz o todos los niveles).

Además compara en un mismo gráfico los **órdenes de crecimiento** habituales —$\\log n$, $n$, $n\\log n$, $n^2$, $n^3$ y $2^n$— con la curva de tu recurrencia, en escala logarítmica, para ver por qué $n\\log n$ gana a $n^2$ y por qué lo exponencial no tiene remedio.`,
  },
  {
    title: "El teorema maestro",
    body: `Sea $e=\\log_b a$ el **exponente crítico**: el árbol de recursión tiene $a^{\\log_b n}=n^{e}$ hojas. Comparando $k$ con $e$:

| Caso | Condición | Resultado | Quién domina |
| --- | --- | --- | --- |
| **1** | $k<e$ | $T(n)=\\Theta\\!\\left(n^{e}\\right)$ | las hojas |
| **2** | $k=e$ | $T(n)=\\Theta\\!\\left(n^{k}\\log^{p+1} n\\right)$ | todos los niveles por igual |
| **3** | $k>e$ | $T(n)=\\Theta\\!\\left(n^{k}\\log^{p} n\\right)$ | la raíz |

En el caso 3 el teorema pide además la **condición de regularidad** $a\\,f(n/b)\\le c\\,f(n)$ con $c<1$, que se cumple siempre para estas funciones. El caso 2 es la versión general (con $p\\ge 0$): con $p=0$ da el conocido $\\Theta(n^k\\log n)$.

**Árbol de recursión.** El nivel $i$ tiene $a^i$ subproblemas de tamaño $n/b^i$, y todo el nivel cuesta $a^i f(n/b^i)$. Si $f(n)=n^k$, ese coste es $n^k(a/b^k)^i$: **crece** con $i$ si $a/b^k>1$ (casos 1), es **constante** si vale 1 (caso 2) y **decrece** si es menor que 1 (caso 3). Sumando los niveles y las hojas se obtiene $T(n)$.

El teorema maestro no cubre todas las recurrencias (por ejemplo $T(n)=T(n-1)+n$, o las de tamaños desiguales como $T(n)=T(n/3)+T(2n/3)+n$); para esas se usa directamente el árbol o la ecuación característica.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**Mergesort:** $T(n)=2T(n/2)+n$. Aquí $a=2$, $b=2$, $k=1$, $p=0$, así que $e=\\log_2 2=1=k$: **caso 2** y $T(n)=\\Theta(n\\log n)$. Con $n=16$, el árbol tiene $4$ niveles de trabajo y cada uno cuesta $16$ (los $2^i$ subproblemas de tamaño $16/2^i$ cuestan $2^i\\cdot 16/2^i=16$), y las $16$ hojas cuestan $1$ cada una: $T(16)=4\\cdot 16+16=80=n\\log_2 n+n$.

**Karatsuba:** $T(n)=3T(n/2)+n$. Ahora $e=\\log_2 3\\approx 1{,}585>k=1$: **caso 1**, $T(n)=\\Theta(n^{\\log_2 3})\\approx\\Theta(n^{1{,}585})$, mejor que el $n^2$ de la multiplicación escolar. Con $n=16$ los niveles cuestan $16,\\,24,\\,36,\\,54$ (crecen con razón $3/2$) y las $81$ hojas, $81$: $T(16)=211$.

**Búsqueda binaria:** $T(n)=T(n/2)+1$ da $e=0=k$: caso 2 con $p=0$, $\\Theta(\\log n)$. **Strassen:** $T(n)=7T(n/2)+n^2$ da $e=\\log_2 7\\approx 2{,}807>2$: caso 1, $\\Theta(n^{\\log_2 7})$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para analizar la **complejidad de los algoritmos de divide y vencerás** de Algoritmia: ordenación por mezcla, búsqueda binaria, multiplicación de enteros o de matrices. Cambia $a$, $b$ y $f(n)$ y mira cómo se mueve el caso: si subes $a$ (más subproblemas) dominan las hojas, y si subes $k$ (más trabajo al dividir y combinar) domina la raíz.

Cuenta los costes reales con la [simulación de algoritmos de ordenación](/herramientas/algoritmos-de-ordenacion) y la [búsqueda binaria](/herramientas/busqueda-lineal-y-binaria).`,
  },
]
