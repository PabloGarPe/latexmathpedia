import type { ToolSection } from "../registry.ts"

export const darbouxContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Las **sumas inferior y superior de Darboux** de una función en una partición uniforme, cómo se estrechan al refinar la partición, una **suma de Riemann** con la etiqueta que elijas y si la función parece **integrable**.`,
  },
  {
    title: "Teoría",
    body: `Para una partición $P=\\{x_0<\\dots<x_n\\}$ y $f$ acotada, $L(f,P)=\\sum m_i\\,\\Delta x_i$ y $U(f,P)=\\sum M_i\\,\\Delta x_i$, con $m_i,M_i$ el mínimo y el máximo de $f$ en cada subintervalo. Refinar $P$ aumenta $L$ y disminuye $U$, y siempre $L(f,P)\\le U(f,Q)$. $f$ es **integrable** si $\\sup_P L=\\inf_P U$, que equivale a que para todo $\\varepsilon$ exista $P$ con $U-L<\\varepsilon$. Las funciones continuas y las monótonas son integrables; la de Dirichlet no ($L=0$ y $U=b-a$ siempre).

Los mínimos y máximos se buscan muestreando cada subintervalo, así que son exactos para funciones monótonas y aproximados para el resto.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Para $f(x)=x^2$ en $[0,1]$ con $n=4$: $L=\\tfrac1{4}\\left(0+\\tfrac1{16}+\\tfrac4{16}+\\tfrac9{16}\\right)=\\tfrac7{32}$ y $U=\\tfrac14\\left(\\tfrac1{16}+\\tfrac4{16}+\\tfrac9{16}+1\\right)=\\tfrac{15}{32}$. La integral $\\tfrac13$ queda entre las dos.`,
  },
]
