import type { ToolSection } from "../registry.ts"

export const matrixOperationsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Evalúa una **expresión con matrices** escrita como en un papel, por ejemplo $2A-B^{\\mathsf T}C$, $(A+B)^2$ o $A^{-1}B$, con **fracciones exactas** y mensajes claros cuando las dimensiones no encajan. Muestra el resultado y las operaciones intermedias.`,
  },
  {
    title: "Reglas",
    body: `La suma y la resta exigen matrices del mismo tamaño. El producto $AB$ exige que las columnas de $A$ igualen las filas de $B$ y da una matriz de $m\\times p$ si $A$ es $m\\times n$ y $B$ es $n\\times p$; no es conmutativo. Se cumple $(AB)^{\\mathsf T}=B^{\\mathsf T}A^{\\mathsf T}$ y $(AB)^{-1}=B^{-1}A^{-1}$. Solo las matrices cuadradas se pueden elevar a una potencia, y solo las de determinante no nulo tienen inversa.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $A=\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}$ se tiene $A^2=\\begin{pmatrix}7&10\\\\15&22\\end{pmatrix}$ y $A^{-1}=\\begin{pmatrix}-2&1\\\\ \\tfrac32&-\\tfrac12\\end{pmatrix}$. Comprobación: $AA^{-1}=I$.`,
  },
]
