import type { ToolSection } from "../registry.ts"

export const sequenceContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Estudia una sucesión de términos $a_n$: si **converge**, **diverge** u **oscila**, su monotonía, sus cotas, sus límites superior e inferior y el $N$ de la definición $\\varepsilon$–$N$ para el $\\varepsilon$ que elijas. También comprueba la **condición de Cauchy**.`,
  },
  {
    title: "Definiciones",
    body: `$a_n\\to L$ si para todo $\\varepsilon>0$ existe $N$ tal que $|a_n-L|<\\varepsilon$ para todo $n\\ge N$. Una sucesión es de **Cauchy** si para todo $\\varepsilon>0$ existe $N$ con $|a_n-a_m|<\\varepsilon$ para todo $n,m\\ge N$; en $\\mathbb R$ ser de Cauchy equivale a converger. Toda sucesión convergente está acotada, y toda monótona y acotada converge (al supremo si crece, al ínfimo si decrece). $\\limsup a_n$ y $\\liminf a_n$ son el mayor y el menor de los valores de adherencia, y $a_n\\to L$ si y solo si ambos valen $L$.

Los cálculos son numéricos: se miran los términos hasta $n=20\\,000$ y los de $n\\approx10^3,\\dots,10^6$. Un «converge» significa «no se ha visto fallar» y no sustituye a la demostración.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $a_n=\\dfrac{2n+1}{n+3}$ el límite es $2$ y $|a_n-2|=\\dfrac5{n+3}<\\varepsilon\\iff n>\\dfrac5\\varepsilon-3$. Con $\\varepsilon=0{,}1$ hace falta $n>47$, es decir $N=48$.`,
  },
]
