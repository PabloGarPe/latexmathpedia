import type { ToolSection } from "../registry.ts"

export const linearCodeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Con una matriz **generatriz** o de **control** sobre $\\mathbb{F}_q$ ($q\\le9$) calcula los parámetros $[n,k,d]_q$, las dos matrices en forma reducida y en **forma estándar**, la lista de palabras, los **polinomios de pesos** del código y de su **dual**, si es autoortogonal o autodual, las cotas de Singleton y de Hamming y, hasta longitud 8, el **grupo de automorfismos**.

También **extiende**, **perfora** o **recorta** el código y compara los parámetros de antes y después.`,
  },
  {
    title: "Cómo funciona",
    body: `**Matrices.** Las filas de $G$ ($k\\times n$) son una base del código. Las de $H$ ($(n-k)\\times n$) son las ecuaciones de control: $x$ está en el código si y solo si $Hx^t=0$. Siempre $GH^t=0$. Si $G=(I_k\\mid A)$, entonces $H=(-A^t\\mid I_{n-k})$.

**Distancia.** Al ser lineal, $d$ es el menor **peso** de una palabra no nula, y también el menor número de columnas linealmente dependientes de $H$.

**Dual.** Lo genera $H$ y lo controla $G$. Si $W(X,Y)=\\sum A_iX^iY^{n-i}$, la identidad de MacWilliams da sus pesos sin enumerarlo:

$$W^\\perp(X,Y)=q^{-k}\\,W\\big(Y-X,\\;Y+(q-1)X\\big).$$

**Cotas.** Singleton: $d\\le n-k+1$. Hamming: $\\sum_{i\\le t}\\binom ni(q-1)^i\\le q^{n-k}$, con $t=\\lfloor(d-1)/2\\rfloor$. Si se alcanza la primera el código es MDS; si se alcanza la segunda, perfecto.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $H=\\begin{pmatrix}1&1&1&0\\\\1&0&0&1\\end{pmatrix}$ sobre $\\mathbb{F}_2$, las ecuaciones son $x_1+x_2+x_3=0$ y $x_1+x_4=0$.

- **Palabras:** 0000, 0110, 1011 y 1101. Es un $[4,2,2]_2$.
- **Pesos:** $W(X)=1+X^2+2X^3$.
- **Dual:** en este caso $W^\\perp(X)=1+X^2+2X^3$, el mismo polinomio, aunque el código no es autodual.
- Las columnas 2 y 3 de $H$ son iguales, luego dependientes: por eso $d=2$.

Con el código de Hamming $[7,4,3]_2$ se obtiene $W(X)=1+7X^3+7X^4+X^7$ y $W^\\perp(X)=1+7X^4$: las siete palabras no nulas del dual tienen peso 4.`,
  },
]
