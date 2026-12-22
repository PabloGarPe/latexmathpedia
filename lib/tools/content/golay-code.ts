import type { ToolSection } from "../registry.ts"

export const golayCodeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Trabaja con los cuatro códigos de Golay: $\\mathcal{G}_{24}=[24,12,8]_2$, $\\mathcal{G}_{23}=[23,12,7]_2$, $\\mathcal{G}_{12}=[12,6,6]_3$ y $\\mathcal{G}_{11}=[11,6,5]_3$. Codifica una información, añade los errores que se pidan y descodifica. En los binarios se ve cada intento del algoritmo; en los ternarios, el síndrome. También da la matriz generatriz y el polinomio de pesos.`,
  },
  {
    title: "Cómo funciona",
    body: `**Matrices.** $\\mathcal{G}_{24}$ y $\\mathcal{G}_{12}$ son sistemáticos, $G=(I\\mid A)$ con $A$ simétrica, y autoduales. Quitándoles una posición salen $\\mathcal{G}_{23}$ y $\\mathcal{G}_{11}$, que son **perfectos**: las bolas de radio 3 y 2 llenan el espacio.

**Descodificar $\\mathcal{G}_{24}$.** Se escribe lo recibido como $y=(l,r)$ y se calculan dos síndromes, $s_G=l+rA$ y $s_H=lA+r$.

1. Si $s_G$ pesa 3 o menos, los errores están en la mitad izquierda y son $s_G$.
2. Si $s_H$ pesa 3 o menos, están en la derecha y son $s_H$.
3. Si no, se prueba a cambiar una posición de una mitad: cuando se acierta, el síndrome de la otra pesa 2 o menos.
4. Si nada funciona, ha habido más de tres errores.

**$\\mathcal{G}_{23}$** se descodifica añadiendo un bit que haga impar el peso y usando lo anterior.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Con $\\mathcal{G}_{24}$, la información 101000000000 se codifica como

\`101000000000 101000111010\`.

Si fallan las posiciones 3, 15 y 20, llega \`100000000000 100000101010\`. Hay un error a la izquierda y dos a la derecha: ni $s_G$ (peso 7) ni $s_H$ (peso 9) sirven. Al cambiar la posición 3, $s_H$ pasa a pesar 2 y señala justo las posiciones 15 y 20.

**La quiniela.** En $\\mathcal{G}_{11}$ cada bola de radio 2 tiene $1+11\\cdot2+55\\cdot4=243=3^5$ palabras. Como hay $3^6=729$ palabras en el código y $3^6\\cdot3^5=3^{11}$, cualquier resultado de 11 partidos difiere en dos o menos de alguna de las 729 apuestas.`,
  },
]
