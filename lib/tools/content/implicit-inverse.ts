import type { ToolSection } from "../registry.ts"

export const implicitInverseContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Aplica el **teorema de la función implícita** a $F(x,y)=0$ o $F(x,y,z)=0$ y el **teorema de la función inversa** a $f(x,y)=(u,v)$, dando las derivadas de la función despejada o de la inversa **sin necesidad de despejar**.`,
  },
  {
    title: "Teoremas",
    body: `**Implícita.** Si $F$ es $C^1$, $F(a,b)=0$ y $\\dfrac{\\partial F}{\\partial y}(a,b)\\ne0$, existe una única $g$ de clase $C^1$ cerca de $a$ con $g(a)=b$ y $F(x,g(x))=0$, y $g'(x)=-\\dfrac{F_x}{F_y}$. Con tres variables, $\\dfrac{\\partial z}{\\partial x}=-\\dfrac{F_x}{F_z}$ y $\\dfrac{\\partial z}{\\partial y}=-\\dfrac{F_y}{F_z}$. **Inversa.** Si $f$ es $C^1$ y $\\det Df(x_0)\\ne0$, $f$ es invertible cerca de $x_0$ con inversa $C^1$ y $D(f^{-1})(f(x_0))=Df(x_0)^{-1}$. La función inversa es el caso particular de la implícita con $F(x,y)=f(x)-y$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $x^2+y^2=25$, punto $(3,4)$: $F_y=8\\ne0$, así que $y=g(x)$ y $g'(3)=-\\dfrac{F_x}{F_y}=-\\dfrac68=-\\dfrac34$. En $(5,0)$ es $F_y=0$ y no se puede despejar $y$ (la tangente es vertical). Para las coordenadas polares $(x,y)\\mapsto(x\\cos y,x\\sin y)$ el determinante vale $x$, así que es localmente invertible salvo en $x=0$.`,
  },
]
