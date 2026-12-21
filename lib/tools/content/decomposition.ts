import type { ToolSection } from "../registry.ts"

export const decompositionContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Factoriza una matriz y muestra los factores. Las factorizaciones del tema 6 de Análisis Numérico Matricial: **LU sin pivoteo** (con las matrices elementales una a una y los menores principales), **LDLᵀ**, **Cholesky** $A=GG^{T}$, **QR** reducida y **QR completa** ($Q$ de $m\\times m$); la LU con **pivoteo parcial** $PA=LU$ para cuando la otra no existe; **resolver $Ax=b$** con las sustituciones progresiva y regresiva; y la **iteración de Cholesky** $A_{k+1}=G^{T}G$.`,
  },
  {
    title: "Fórmulas",
    body: `- **LU sin pivoteo:** $A=LU$ con $L$ triangular inferior de diagonal 1. Existe y es única si $\\det A_k\\neq0$ para $k=1,\\dots,n-1$, y entonces $u_{kk}=\\det A_k/\\det A_{k-1}$.
- **LDLᵀ:** $A=LDL^{T}$ si $A$ es simétrica; $D$ es la diagonal de $U$.
- **Cholesky:** $A=GG^{T}$ con $g_{ii}>0$, solo si $A$ es simétrica definida positiva ($G=LD^{1/2}$).
- **QR completa:** $A=QR$, $Q$ ortogonal de $m\\times m$ y $R$ de $m\\times n$.
- **Resolver:** $Ly=b$ (progresiva), $Ux=y$ (regresiva).
- **Iteración de Cholesky:** $A_0=A=G_0G_0^{T}$, $A_{k+1}=G_k^{T}G_k$; cada $A_k$ es semejante a $A$ y tiende a una diagonal.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$$A=\\begin{pmatrix}2&2&2\\\\4&7&7\\\\6&18&22\\end{pmatrix}\\ \\Longrightarrow\\ L=\\begin{pmatrix}1&0&0\\\\2&1&0\\\\3&4&1\\end{pmatrix},\\quad U=\\begin{pmatrix}2&2&2\\\\0&3&3\\\\0&0&4\\end{pmatrix}$$

Los multiplicadores son $m_{21}=2$, $m_{31}=3$ y $m_{32}=4$, y los menores principales $2$, $6$ y $24$ dan los pivotes $2$, $6/2=3$ y $24/6=4$. Con $b=(5,11,22)$: $Ly=b$ da $y=(5,1,3)$ y $Ux=y$ da $x=\\big(\\tfrac{13}{6},-\\tfrac{5}{12},\\tfrac34\\big)$, exacta.

Si $a_{11}=0$ (por ejemplo $\\begin{pmatrix}0&1\\\\1&1\\end{pmatrix}$) no existe LU sin intercambiar filas, aunque sí $PA=LU$.`,
  },
  {
    title: "Cuándo usarla",
    body: `**LU** para varios sistemas con la misma matriz: se factoriza una vez ($\\tfrac23n^3$ operaciones) y cada sistema cuesta del orden de $n^2$. **LDLᵀ** y **Cholesky** si $A$ es simétrica: cuestan $\\tfrac13n^3$ (Cholesky además necesita $n$ raíces cuadradas, pero es más estable) y Cholesky sirve para probar que es definida positiva. **QR** para mínimos cuadrados, porque no empeora el condicionamiento como las ecuaciones normales.`,
  },
]
