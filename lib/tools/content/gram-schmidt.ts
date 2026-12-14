import type { ToolSection } from "../registry.ts"

export const gramSchmidtContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Ortonormaliza las columnas de $A$ con **Gram-Schmidt clásico y modificado**, paso a paso, y compara la **pérdida de ortogonalidad** $\\|Q^TQ-I\\|$ de ambos con la factorización de Householder.`,
  },
  {
    title: "Fórmulas",
    body: `$$q_j=\\frac{v_j}{\\|v_j\\|},\\qquad v_j=a_j-\\sum_{i<j}(q_i^Ta_j)\\,q_i$$

El **clásico** calcula todos los coeficientes con la columna original $a_j$; el **modificado**, con el vector que va quedando. Con aritmética exacta dan lo mismo; en coma flotante, el modificado pierde mucha menos ortogonalidad.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `La matriz de Läuchli, con columnas $(1,\\varepsilon,0,0)$, $(1,0,\\varepsilon,0)$ y $(1,0,0,\\varepsilon)$ y $\\varepsilon=10^{-8}$, es casi de rango 1. Como $1+\\varepsilon^2$ se redondea a $1$, el clásico devuelve dos columnas que forman entre sí un ángulo de $60^\\circ$ en lugar de $90^\\circ$; el modificado mantiene un error del orden de $10^{-8}$.`,
  },
  {
    title: "Cuándo usarla",
    body: `Para hacer una factorización $QR$ a mano y para ver por qué en la práctica se usa el modificado o Householder. La descomposición $QR$ y otras están en [LU, Cholesky y QR](/herramientas/descomposicion-lu-cholesky-qr).`,
  },
]
