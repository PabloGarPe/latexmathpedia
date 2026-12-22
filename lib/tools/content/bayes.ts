import type { ToolSection } from "../registry.ts"

export const bayesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dado un **sistema completo de sucesos** $A_1,\\dots,A_k$ (disjuntos y con unión igual a todo el espacio) con sus probabilidades $P(A_i)$ y las probabilidades $P(B\\mid A_i)$ de un suceso $B$, calcula $P(B)$ con la **fórmula de la probabilidad total** y las probabilidades a posteriori $P(A_i\\mid B)$ con la **fórmula de Bayes**.`,
  },
  {
    title: "Fórmulas",
    body: `$$P(B)=\\sum_{i=1}^{k}P(A_i)\\,P(B\\mid A_i),\\qquad P(A_i\\mid B)=\\frac{P(A_i)\\,P(B\\mid A_i)}{P(B)}$$

Si los $P(A_i)$ no suman 1 no forman un sistema completo y las fórmulas no valen. La herramienta muestra también $P(A_i\\mid \\overline B)$, reemplazando $P(B\\mid A_i)$ por $1-P(B\\mid A_i)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Tres máquinas fabrican el 50 %, el 30 % y el 20 % de las piezas con defectuosas del 2 %, 3 % y 5 %. $P(B)=0{,}5\\cdot0{,}02+0{,}3\\cdot0{,}03+0{,}2\\cdot0{,}05=0{,}029$ y, si una pieza es defectuosa, la probabilidad de que sea de la máquina A es $0{,}01/0{,}029\\approx0{,}345$. Otro caso típico: con una prevalencia del 1 %, una prueba con sensibilidad del 99 % y 5 % de falsos positivos solo da un 16,7 % de probabilidad de estar enfermo tras un positivo.`,
  },
]
