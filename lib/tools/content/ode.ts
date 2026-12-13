import type { ToolSection } from "../registry.ts"

export const odeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve el problema de valor inicial $y'=f(x,y)$, $y(x_0)=y_0$ con los métodos de **Euler**, **Heun** y **Runge-Kutta 4**, compara el error al reducir el paso y dibuja el **campo de direcciones** con las soluciones.`,
  },
  {
    title: "Fórmulas",
    body: `$$\\text{Euler: } y_{n+1}=y_n+hf(x_n,y_n)$$

$$\\text{Heun: } y_{n+1}=y_n+\\tfrac h2\\big(k_1+f(x_n+h,\\,y_n+hk_1)\\big)$$

$$\\text{RK4: } y_{n+1}=y_n+\\tfrac h6(k_1+2k_2+2k_3+k_4)$$

Sus errores globales son $O(h)$, $O(h^2)$ y $O(h^4)$: al dividir el paso por dos se dividen aproximadamente por 2, 4 y 16.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$y'=x-y$, $y(0)=1$, con solución exacta $y=x-1+2e^{-x}$, así que $y(1)=0{,}735759$. Con $h=0{,}1$:

- Euler: $0{,}697357$.
- Heun: $0{,}737082$.
- RK4: $0{,}735760$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Cuando la ecuación no se puede resolver a mano. RK4 es la opción por defecto; Euler sirve para entender la idea. Con problemas **rígidos** estos métodos explícitos necesitan pasos muy pequeños y conviene uno implícito.`,
  },
]
