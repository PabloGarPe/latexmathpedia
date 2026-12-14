import type { ToolSection } from "../registry.ts"

export const weightedContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Construye fórmulas de cuadratura $\\int_\\alpha^\\beta f\\,\\omega\\approx\\sum\\lambda_if(x_i)$ con **función peso** $\\omega$ y, si quieres, con **nodos prefijados**: da los polinomios ortogonales mónicos por Gram-Schmidt, los nodos, los pesos, el grado de precisión y el valor de la fórmula sobre tu función.`,
  },
  {
    title: "Fórmulas",
    body: `Con $n$ nodos, de ellos $m$ libres y $n-m$ prefijados fuera de $(\\alpha,\\beta)$, el grado de precisión máximo es $n+m-1$. Se alcanza cuando la fórmula es de tipo interpolatorio,

$$\\lambda_i=\\int_\\alpha^\\beta L_i(x)\\,\\omega(x)\\,dx$$

y el polinomio de los nodos libres es ortogonal a los de grado menor que $m$ respecto del peso $\\hat\\omega=\\sigma\\,\\omega\\prod_{j>m}(x-x_j)$, con $\\sigma=\\pm1$ para que sea positivo.

| Libres | Prefijados | Grado | Nombre |
|---|---|---|---|
| $m=n$ | ninguno | $2n-1$ | Gauss |
| $m=n-1$ | un extremo | $2n-2$ | Radau |
| $m=n-2$ | los dos extremos | $2n-3$ | Lobatto |`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$\\int_{-1}^1\\dfrac{x^2\\log(1+x^2)}{\\sqrt{1-x^2}}\\,dx\\approx0{,}8608$. Newton-Cotes no sirve porque el integrando se dispara en $\\pm1$; se toma $\\omega=1/\\sqrt{1-x^2}$ y $f=x^2\\log(1+x^2)$.

Con $n=2$: $p_2=x^2-\\tfrac12$, nodos $\\pm\\tfrac{\\sqrt2}{2}$, pesos $\\tfrac\\pi2$ y aproximación $0{,}6369$. Cada nodo más reduce el error en un orden de magnitud: con 6 ya da $0{,}8608$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios del Tema 1: hallar polinomios ortogonales, construir una fórmula con nodos impuestos y comprobar su grado. Para aplicar Gauss, Radau o Lobatto en un intervalo cualquiera con $\\omega=1$, usa [cuadratura gaussiana](/herramientas/cuadratura-gaussiana).`,
  },
]
