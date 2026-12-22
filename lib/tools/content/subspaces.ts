import type { ToolSection } from "../registry.ts"

export const subspacesContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Con **vectores de $\\mathbb{R}^n$** (con fracciones exactas) estudia su **independencia lineal**, el **rango**, una **base** y las **relaciones de dependencia** entre ellos, y las **ecuaciones implícitas** del subespacio que generan. Con **dos subespacios** $U$ y $W$ calcula bases de $U+W$ y $U\\cap W$, comprueba la **fórmula de Grassmann** y dice si la suma es **directa** o si $U\\oplus W=\\mathbb{R}^n$ (subespacios suplementarios). Responde también si un vector pertenece a ellos.`,
  },
  {
    title: "Cómo se calcula",
    body: `La **base** se obtiene por la forma escalonada reducida de la matriz con los vectores por filas; las **ecuaciones implícitas** son el núcleo de esa matriz (cada vector del núcleo es una ecuación $a\\cdot x=0$). Las **relaciones de dependencia** son el núcleo de la matriz con los vectores por columnas. La **intersección** resuelve a la vez las ecuaciones de $U$ y de $W$, y la **suma** es el subespacio generado por todas las bases. Siempre se cumple
$$\\dim(U+W)=\\dim U+\\dim W-\\dim(U\\cap W).$$
La suma es directa si $U\\cap W=\\{0\\}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `$U=\\langle(1,0,0),(0,1,0)\\rangle$ y $W=\\langle(0,1,0),(0,0,1)\\rangle$ en $\\mathbb{R}^3$: $U+W=\\mathbb{R}^3$, $U\\cap W=\\langle(0,1,0)\\rangle$ y $3=2+2-1$; la suma no es directa. Con $U=\\langle(1,0,0)\\rangle$ y el mismo $W$, la intersección es $\\{0\\}$ y $U\\oplus W=\\mathbb{R}^3$.`,
  },
]
