import type { ToolSection } from "../registry.ts"

export const quaternionContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Opera con **cuaterniones de Hamilton** $\\mathbb{H}=\\{a+bi+cj+dk\\}$ con coeficientes enteros, decimales o fracciones, todo en **aritmética exacta**. Con dos cuaterniones $a$ y $b$ calcula la suma, el producto $ab$ **y el producto en el otro orden** $ba$ (con el conmutador $ab-ba$, para ver que $\\mathbb{H}$ **no es conmutativo**), el conjugado, la norma, el inverso $q^{-1}$ y cualquier potencia $a^n$, también negativa. Comprueba que $\\|ab\\|^2=\\|a\\|^2\\|b\\|^2$ y enseña la tabla del producto de la base $\\{1,i,j,k\\}$.`,
  },
  {
    title: "Cómo funciona",
    body: `**El producto.** Se expande por bilinealidad con la tabla de la base: $i^2=j^2=k^2=-1$, $ij=k=-ji$, $jk=i=-kj$, $ki=j=-ik$. Para $q_1=a_1+b_1i+c_1j+d_1k$ y $q_2=a_2+b_2i+c_2j+d_2k$ la parte real del producto es $a_1a_2-b_1b_2-c_1c_2-d_1d_2$, y las de $i$, $j$ y $k$ salen igual, con los signos de la tabla.

**Conjugado y norma.** $\\bar q=a-bi-cj-dk$ y $q\\bar q=\\bar q q=a^2+b^2+c^2+d^2=\\|q\\|^2$, un número real que solo es $0$ si $q=0$.

**Inverso.** Si $q\\neq0$, $q^{-1}=\\dfrac{\\bar q}{\\|q\\|^2}$, porque $q\\cdot\\dfrac{\\bar q}{\\|q\\|^2}=1=\\dfrac{\\bar q}{\\|q\\|^2}\\cdot q$. Por eso $\\mathbb{H}$ es un **anillo de división**, pero no un cuerpo ni un dominio de integridad en el sentido de la asignatura (no es conmutativo).

**Subanillos.** $\\mathbb{R}\\le\\mathbb{C}\\le\\mathbb{H}$ y $\\mathbb{Z}1+\\mathbb{Z}i+\\mathbb{Z}j+\\mathbb{Z}k\\le\\mathbb{H}$: los productos de elementos de la base son $\\pm$ elementos de la base, así que los coeficientes siguen siendo enteros. La herramienta avisa de si los dos están en ese subanillo.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $a=i$ y $b=j$: $ab=ij=k$ y $ba=ji=-k$, así que $ab-ba=2k\\neq0$ y no conmutan. Además $\\|a\\|^2=\\|b\\|^2=1$ y $\\|ab\\|^2=\\|k\\|^2=1$.

Con $a=1+2i-j+3k$: $\\bar a=1-2i+j-3k$ y $\\|a\\|^2=1+4+1+9=15$, luego

$$a^{-1}=\\frac{1-2i+j-3k}{15}=\\frac{1}{15}-\\frac{2}{15}i+\\frac{1}{15}j-\\frac{1}{5}k.$$

Y $a\\cdot a^{-1}=\\dfrac{a\\bar a}{15}=\\dfrac{15}{15}=1$. Los cuaterniones puros (parte real $0$) cumplen $q^2=-\\|q\\|^2$: por ejemplo $(2i+j)^2=-5$.`,
  },
  {
    title: "Cuándo usarla",
    body: `En Álgebra 1, para comprobar a mano el producto no conmutativo de cuaterniones, el inverso $\\bar q/\\|q\\|^2$ o que $\\mathbb{H}$ es un anillo de división, y para ver con ejemplos que $ab\\neq ba$. Si lo que necesitas es el anillo de los enteros gaussianos $\\mathbb{Z}[i]$, usa la herramienta de $\\mathbb{Z}[\\sqrt n]$, y para anillos no conmutativos de grupos, la del anillo grupo (con $Q_8$ salen las unidades $\\pm1,\\pm i,\\pm j,\\pm k$).`,
  },
]
