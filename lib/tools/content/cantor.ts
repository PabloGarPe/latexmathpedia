import type { ToolSection } from "../registry.ts"

export const cantorContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Calcula la **función de pareja** que numera los pares de naturales, su inversa, y la **codificación de programas While** como números naturales. Con ella cada programa tiene un número y cada número es un programa, que es lo que hace falta para hablar de la enumeración de las funciones computables, de la función universal y del problema de la parada.

Hay dos funciones de pareja a elegir, $\\langle x,y\\rangle$ y su inversa $z\\mapsto(x,y)$, ambas biyecciones $\\mathbb{N}\\times\\mathbb{N}\\to\\mathbb{N}$.`,
  },
  {
    title: "Fórmulas",
    body: `**Cantor** recorre el plano por diagonales:

$$\\langle x,y\\rangle=\\frac{(x+y)(x+y+1)}{2}+y,\\qquad w=\\left\\lfloor\\frac{\\sqrt{8z+1}-1}{2}\\right\\rfloor,\\quad y=z-\\frac{w(w+1)}{2},\\quad x=w-y.$$

**Potencias de 2** usa la factorización de $z+1$:

$$\\langle x,y\\rangle=2^x(2y+1)-1,\\qquad z+1=2^x(2y+1).$$

Con una función de pareja fija, un programa se codifica así. Una **instrucción** es $4i$ para $X_i:=0$, $4i+1$ para $X_i:=X_i+1$, $4i+2$ para $X_i:=X_i-1$ y $4\\langle i,c(P)\\rangle+3$ para \`while Xi ≠ 0 do P od\`. Un **programa** es una lista de instrucciones: $c(\\varepsilon)=0$ y $c(I\\,P)=1+\\langle c(I),c(P)\\rangle$. Es una biyección con $\\mathbb{N}$, así que el número $n$ es siempre un programa.

La variable $Y$ es $X_0$. Esta codificación es una de las posibles: si en tus apuntes el orden de las etiquetas o el de los pares es otro, los números cambian pero la idea es la misma.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con la pareja de Cantor, $\\langle 2,3\\rangle=\\frac{5\\cdot 6}{2}+3=18$ y, al revés, $z=100$ da $w=\\lfloor(\\sqrt{801}-1)/2\\rfloor=13$, $y=100-91=9$ y $x=13-9=4$: $100=\\langle 4,9\\rangle$.

El programa \`X1 := X1 + 1\` tiene la instrucción $4\\cdot 1+1=5$, así que su código es $1+\\langle 5,0\\rangle=1+15=16$. El programa vacío es el $0$ y \`X0 := 0\` es el $1$. Con \`while X1 ≠ 0 do X1 := X1 - 1 od\` el cuerpo es la lista de una instrucción, $1+\\langle 6,0\\rangle=22$; el bucle es $4\\langle 1,22\\rangle+3=4\\cdot 298+3=1195$ y el programa $1+\\langle 1195,0\\rangle=714\\,611$. La herramienta enseña cada uno de esos pasos.

Los códigos crecen muy deprisa: con la pareja de potencias de 2, un solo while ya tiene más de 300 cifras.`,
  },
]
