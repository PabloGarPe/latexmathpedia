import type { ToolSection } from "../registry.ts"

export const linearOdeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve la **EDO lineal de orden $n$ con coeficientes constantes** $a_ny^{(n)}+\\dots+a_1y'+a_0y=f(t)$. De la **ecuación característica** saca las raíces con su multiplicidad exacta y la base de soluciones de la homogénea, también con raíces complejas múltiples. Si el término independiente es $f(t)=P(t)\\,e^{at}\\cos(bt)$ o $P(t)\\,e^{at}\\sin(bt)$, halla una solución particular por **coeficientes indeterminados**, distinguiendo el caso resonante del no resonante, y enseña el sistema de los coeficientes.`,
  },
  {
    title: "Fórmulas",
    body: `Cada raíz $\\lambda$ de $p(\\lambda)=a_n\\lambda^n+\\dots+a_0$ con multiplicidad $m$ aporta $e^{\\lambda t},\\ te^{\\lambda t},\\ \\dots,\\ t^{m-1}e^{\\lambda t}$. Un par $\\alpha\\pm\\beta i$ de multiplicidad $m$ aporta $t^ke^{\\alpha t}\\cos(\\beta t)$ y $t^ke^{\\alpha t}\\sin(\\beta t)$, con $k<m$.

Para $f(t)=P(t)e^{at}\\cos(bt)$ con $P$ de grado $d$, sea $\\mu=a+bi$ y $s$ su multiplicidad como raíz de $p$ ($s=0$ si no lo es). Se propone

$$y_p=t^s e^{at}\\big[Q(t)\\cos(bt)+R(t)\\sin(bt)\\big],\\qquad \\deg Q,\\ \\deg R\\le d.$$

El factor $t^s$ es lo que distingue el **caso resonante** ($s>0$).`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$y''-2y'+y=te^{t}$. La ecuación característica $\\lambda^2-2\\lambda+1=(\\lambda-1)^2$ tiene la raíz doble $\\lambda=1$, así que $y_h=C_1e^t+C_2te^t$. Como $\\mu=1$ es raíz doble, $s=2$ y se propone $y_p=t^2(A_0+A_1t)e^t$. Al sustituir queda $6A_1t+2A_0=t$, así que $A_0=0$ y $A_1=\\tfrac16$:

$$y=C_1e^t+C_2te^t+\\tfrac16t^3e^t.$$

Otro caso resonante: $y''+y=\\cos t$ da $y_p=\\tfrac12t\\sin t$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En los ejercicios del Tema 15 y para comprobar la forma de $y_p$ antes de hacer las cuentas, que es donde más se falla: olvidar el $t^s$ en el caso resonante o el seno cuando el término solo lleva coseno. Una ecuación de orden $n$ equivale a un sistema de primer orden, que se resuelve con la [exponencial de una matriz](/herramientas/exponencial-de-una-matriz).`,
  },
]
