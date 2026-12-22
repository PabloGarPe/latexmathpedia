import type { ToolSection } from "../registry.ts"

export const frenetContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dada una **curva parametrizada** $\\alpha(t)=(x(t),y(t),z(t))$ en el plano o el espacio, calcula en un punto $t_0$ su **velocidad**, el **triedo de Frenet** $\\{T,N,B\\}$, la **curvatura** $\\kappa$, la **torsión** $\\tau$ y el círculo osculador, y la **longitud de arco** entre dos parámetros. También diagnostica si la curva es regular, plana o una hélice, y dibuja la curva.`,
  },
  {
    title: "Fórmulas",
    body: `Para una parametrización regular cualquiera (no hace falta la natural):

$$T=\\frac{\\alpha'}{|\\alpha'|},\\qquad B=\\frac{\\alpha'\\times\\alpha''}{|\\alpha'\\times\\alpha''|},\\qquad N=B\\times T$$

$$\\kappa=\\frac{|\\alpha'\\times\\alpha''|}{|\\alpha'|^{3}},\\qquad \\tau=\\frac{(\\alpha'\\times\\alpha'')\\cdot\\alpha'''}{|\\alpha'\\times\\alpha''|^{2}}$$

En el plano, $\\kappa=\\dfrac{x'y''-y'x''}{|\\alpha'|^3}$ lleva **signo** (positiva si la curva gira a la izquierda) y $N$ es $T$ girado 90°. La longitud de arco es $L=\\int_a^b|\\alpha'(t)|\\,dt$ y el centro del círculo osculador, $\\alpha+N/\\kappa$. Las derivadas se calculan simbólicamente, no por diferencias finitas.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `La hélice $\\alpha(t)=(2\\cos t,\\,2\\sin t,\\,3t)$ tiene velocidad constante $\\sqrt{2^2+3^2}=\\sqrt{13}$, curvatura $\\kappa=\\dfrac{a}{a^2+b^2}=\\dfrac{2}{13}$ y torsión $\\tau=\\dfrac{b}{a^2+b^2}=\\dfrac{3}{13}$ en todos sus puntos, y por eso se reconoce como hélice circular. El círculo de radio 3, $(3\\cos t,3\\sin t)$, tiene $\\kappa=1/3$ y longitud $6\\pi$ en $[0,2\\pi]$.`,
  },
  {
    title: "Detalles",
    body: `En un punto donde $\\alpha'(t_0)=0$ la curva no es regular (como la cúspide $(t^2,t^3)$ en $t=0$) y no hay triedo. Una recta tiene $\\kappa=0$ y en ella $N$ y $B$ no están definidos. Si das una longitud $s$, la herramienta busca el parámetro $t$ cuyo arco desde $a$ mide $s$: es la **reparametrización por longitud de arco**, calculada por bisección. La longitud sale de una integración numérica de alta precisión.`,
  },
]
