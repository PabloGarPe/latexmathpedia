import type { ToolSection } from "../registry.ts"

export const schurContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `La **triangularización** de una matriz cuadrada y su clasificación (tema 2 de Análisis Numérico Matricial). Calcula la **factorización de Schur** $A=UTU^{*}$ con $U$ unitaria y $T$ triangular superior (admite matrices complejas), y decide si es simétrica o hermítica, antihermítica, unitaria u ortogonal, **normal** ($AA^{*}=A^{*}A$), definida positiva o nilpotente. Con valores propios racionales añade la triangularización exacta del apunte, $T=P^{-1}AP$ con fracciones. Otro modo comprueba la **SVD y la pseudoinversa de Moore-Penrose**.`,
  },
  {
    title: "Fórmulas",
    body: `$$A=UTU^{*},\\quad U^{*}U=I,\\quad \\operatorname{diag}(T)=(\\lambda_1,\\dots,\\lambda_n),\\quad \\|A\\|_F^2=\\sum|\\lambda_i|^2+\\|N\\|_F^2$$

$A$ es normal si y solo si $N=0$, es decir, si $T$ es diagonal (teorema espectral). Las cuatro condiciones de Moore-Penrose:

$$AA^{+}A=A,\\qquad A^{+}AA^{+}=A^{+},\\qquad (AA^{+})^{*}=AA^{+},\\qquad (A^{+}A)^{*}=A^{+}A$$

$$|\\det A|=\\prod\\sigma_i,\\qquad A^{+}=(A^{*}A)^{-1}A^{*}\\ \\text{(rango máximo por columnas)}$$

$$(AB)^{+}\\ne B^{+}A^{+}\\ \\text{en general}$$`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$A=\\begin{pmatrix}1&-2\\\\2&1\\end{pmatrix}$ es normal ($AA^{T}=5I=A^{T}A$): sus valores propios son $1\\pm2i$ y $T$ es diagonal. En cambio $\\begin{pmatrix}1&5\\\\0&1\\end{pmatrix}$ no lo es: ya es triangular, con $\\|A\\|_F^2-\\sum|\\lambda_i|^2=27-2=25=\\|N\\|_F^2$.

Triangularización exacta de $\\begin{pmatrix}2&1&1\\\\0&2&1\\\\0&0&3\\end{pmatrix}$ con los valores propios $2,2,3$: se toma $\\lambda=2$ con su vector propio, se completa a una base y se repite con el bloque $2\\times2$ que queda.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para comprobar a mano ejercicios de triangularización y de matrices normales, y para verificar una SVD o una pseudoinversa: las cuatro condiciones de Moore-Penrose la caracterizan, y $(AB)^{+}\\ne B^{+}A^{+}$ muestra que, a diferencia de la inversa, la pseudoinversa no invierte el producto. La triangularización exacta solo existe en $\\mathbb Q$ si los valores propios son racionales; con otros se usa Schur numérico.`,
  },
]
