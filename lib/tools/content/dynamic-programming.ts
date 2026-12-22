import type { ToolSection } from "../registry.ts"

export const dynamicProgrammingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Resuelve con **programación dinámica** la mochila 0/1, la subsecuencia común más larga, la distancia de edición, el cambio con el mínimo de monedas y el producto encadenado de matrices. Enseña la tabla completa y **recupera los objetos** recorriéndola hacia atrás.`,
  },
  {
    title: "Principio de Bellman",
    body: `Una solución óptima contiene soluciones óptimas de los subproblemas. Por eso se rellena una tabla de menor a mayor tamaño sin recalcular nada: en la mochila $T[i][w]=\\max(T[i-1][w],\\,T[i-1][w-p_i]+v_i)$; en la distancia de edición $D[i][j]=\\min(D[i-1][j]+1,\\,D[i][j-1]+1,\\,D[i-1][j-1]+[a_i\\ne b_j])$; en el producto de matrices $m[i][j]=\\min_k\\,m[i][k]+m[k+1][j]+d_{i-1}d_kd_j$. Los costes son $O(nW)$, $O(nm)$ y $O(n^3)$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Mochila con pesos $1,3,4,5$, valores $1,4,5,7$ y capacidad $7$: el óptimo es $9$, llevando los objetos de peso $3$ y $4$. Con $10\\times30$, $30\\times5$ y $5\\times60$ conviene multiplicar primero las dos primeras: $1500+3000=4500$ productos frente a $27000$ del otro orden.`,
  },
]
