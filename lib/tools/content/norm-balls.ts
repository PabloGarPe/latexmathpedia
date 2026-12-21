import type { ToolSection } from "../registry.ts"

export const normBallsContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Dibuja las bolas unidad de $\\|\\cdot\\|_p$ y $\\|\\cdot\\|_q$ en el plano, una encajada entre dos de la otra, y da las **mejores constantes de equivalencia** entre las dos normas en $\\mathbb R^n$. También calcula las normas del vector que escribas y el área de cada bola. Admite $p=\\infty$ y exponentes menores que 1, para ver por qué ahí deja de haber norma.`,
  },
  {
    title: "Cómo funciona",
    body: `$$\\|x\\|_p=\\left(\\sum_{i=1}^n|x_i|^p\\right)^{1/p},\\qquad\\|x\\|_\\infty=\\max_i|x_i|.$$

Si $r\\le s$, en $\\mathbb R^n$ se cumple
$$\\|x\\|_s\\le\\|x\\|_r\\le n^{\\frac1r-\\frac1s}\\,\\|x\\|_s.$$
La primera es una igualdad en $e_1=(1,0,\\dots,0)$ y la segunda en $(1,1,\\dots,1)$, así que las constantes no se pueden mejorar.

En términos de bolas, $c\\,\\|x\\|_q\\le\\|x\\|_p\\le C\\,\\|x\\|_q$ equivale a
$$B_q\\!\\left(0,\\tfrac1C\\right)\\subset B_p(0,1)\\subset B_q\\!\\left(0,\\tfrac1c\\right).$$
Por eso todas estas normas dan los mismos abiertos en $\\mathbb R^n$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Entre $\\|\\cdot\\|_1$ y $\\|\\cdot\\|_2$ en $\\mathbb R^2$ las constantes son $1$ y $2^{1-\\frac12}=\\sqrt2$:
$$\\|x\\|_2\\le\\|x\\|_1\\le\\sqrt2\\,\\|x\\|_2.$$
Con $x=(3,-4)$: $\\|x\\|_1=7$, $\\|x\\|_2=5$ y $\\sqrt2\\cdot 5\\approx 7{,}07$.

Con $p=\\tfrac12$, los vectores $e_1$ y $e_2$ tienen «norma» 1, pero
$$\\left\\|\\tfrac12e_1+\\tfrac12e_2\\right\\|_{1/2}=\\left(2\\sqrt{\\tfrac12}\\right)^2=2>1.$$
La bola no es convexa y no se cumple la desigualdad triangular.`,
  },
  {
    title: "Cuándo usarla",
    body: `En **Análisis III**, junto a los espacios $L_p$, y en **Topología** o en cálculo de varias variables cuando se habla de normas equivalentes. Fíjate en que la constante $n^{\\frac1r-\\frac1s}$ crece con la dimensión: en dimensión finita todas las normas son equivalentes, pero en espacios de funciones no lo son. Si buscas las normas de vectores y matrices con más detalle, hay una herramienta propia en Álgebra.`,
  },
]
