import type { ToolSection } from "../registry.ts"

export const weightedContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Construye fórmulas de cuadratura $\\int w(x)f(x)\\,dx\\approx\\sum w_if(x_i)$ con **función peso** y, si quieres, con **nodos prefijados**: da los polinomios ortogonales mónicos en fracciones exactas, los nodos, los pesos y el grado de precisión.`,
  },
  {
    title: "Fórmulas",
    body: `Con el producto escalar $\\langle p,q\\rangle=\\int w\\,p\\,q$, los polinomios ortogonales mónicos cumplen

$$p_{k+1}=(x-\\alpha_k)p_k-\\beta_kp_{k-1},\\qquad\\alpha_k=\\frac{\\langle xp_k,p_k\\rangle}{\\langle p_k,p_k\\rangle},\\qquad\\beta_k=\\frac{\\langle p_k,p_k\\rangle}{\\langle p_{k-1},p_{k-1}\\rangle}$$

Con $m$ nodos fijos $t_j$, los $n-m$ libres son las raíces del polinomio $q$ ortogonal a los de grado menor respecto del peso $w(x)\\prod(x-t_j)$, y el grado de precisión es $2n-1-m$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $w=1$ en $[-1,1]$ y $n=3$, $p_3=x^3-\\tfrac35x$: los nodos son $0$ y $\\pm\\sqrt{3/5}$, los pesos $\\tfrac89$ y $\\tfrac59$, y el grado de precisión 5. Fijando $-1$ salen las fórmulas de Radau, y fijando $-1$ y $1$, las de Lobatto.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para los ejercicios del Tema 1: hallar polinomios ortogonales, construir una fórmula con nodos impuestos y comprobar hasta qué grado es exacta. Para aplicar Gauss, Radau o Lobatto a una función, usa [cuadratura gaussiana](/herramientas/cuadratura-gaussiana).`,
  },
]
