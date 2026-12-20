import type { ToolSection } from "../registry.ts"

export const groupRingContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Opera en el **anillo grupo** $A[G]$: las combinaciones lineales formales $\\sum a_g\\,g$ de los elementos de un grupo finito $G$ con coeficientes en $A=\\mathbb{Z}$, $\\mathbb{Q}$ o $\\mathbb{Z}/m\\mathbb{Z}$. Con $G$ cíclico $C_n$, producto $C_n\\times C_m$, diedral $D_n$ o los cuaterniones $Q_8$, calcula la suma, el producto $ab$ y $ba$, el conmutador, las potencias $a^k$ y el **inverso** de $a$ cuando existe. Dice si $A[G]$ es conmutativo y enseña la tabla de multiplicar del grupo.`,
  },
  {
    title: "Cómo funciona",
    body: `**El producto.** Se extiende el de $G$ por bilinealidad:

$$\\Big(\\sum_g a_g\\,g\\Big)\\Big(\\sum_h b_h\\,h\\Big)=\\sum_k\\Big(\\sum_{gh=k}a_gb_h\\Big)k.$$

Los elementos se escriben con palabras en los generadores ($g$; $g$ y $h$; $r$ y $s$), y la palabra se evalúa en el grupo: en $D_n$, $sr=r^{-1}s$. La identidad es $1_A\\cdot1_G$.

**Conmutatividad.** $A[G]$ es conmutativo si y solo si $A$ lo es y $G$ es abeliano. Con $D_3$ o $Q_8$ aparecen $a,b$ con $ab\\neq ba$ aunque $A=\\mathbb{Z}$ lo sea.

**Inverso.** Como $\\dim A[G]=|G|$ sobre $A$, resolver $a\\cdot x=1$ es un sistema lineal de $|G|$ ecuaciones con la matriz de la multiplicación por $a$. Se resuelve por Gauss en $\\mathbb{Q}$ y en $\\mathbb{Z}/p\\mathbb{Z}$ ($p$ primo); en $\\mathbb{Z}[G]$ el inverso es el de $\\mathbb{Q}[G]$ si tiene coeficientes enteros. Si el sistema es singular, $a$ es un divisor de cero y no es invertible.

**Casos conocidos.** $\\mathbb{Q}[C_n]\\cong\\mathbb{Q}[x]/(x^n-1)$ y $\\mathbb{Z}[Q_8]$ contiene a los cuaterniones $\\pm1,\\pm i,\\pm j,\\pm k$ como unidades de $G$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $\\mathbb{Z}[C_3]$ (con $g^3=1$) y $a=1+g$: $a^2=1+2g+g^2$ y $a^3=2+3g+3g^2$ (los coeficientes de $g^3=1$ se suman a la identidad).

En $\\mathbb{Z}[D_3]$, con $a=r$ y $b=s$: $ab=rs$ y $ba=sr=r^{-1}s=r^2s$, así que $ab\\neq ba$ aunque $\\mathbb{Z}$ sea conmutativo, porque $D_3$ no es abeliano.

En $\\mathbb{Q}[C_2]$, $a=1+g$ no es invertible: $(1+g)(1-g)=1-g^2=0$, es un divisor de cero. En cambio $2+g$ sí lo es, con inverso $\\tfrac{2-g}{3}$, que no está en $\\mathbb{Z}[C_2]$: la herramienta lo señala.`,
  },
  {
    title: "Cuándo usarla",
    body: `En Álgebra 1, con la definición de $A[G]$ y la proposición de que es un anillo unitario si $A$ lo es: para multiplicar a mano con confianza, buscar divisores de cero y ejemplos de anillos **no conmutativos** que no son matrices. Para cuaterniones con coeficientes reales o racionales, la herramienta de cuaterniones; para $\\mathbb{Z}/n\\mathbb{Z}$, la del anillo $\\mathbb{Z}/n\\mathbb{Z}$.`,
  },
]
