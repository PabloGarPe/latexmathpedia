import type { ToolSection } from "../registry.ts"

export const syndromeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Da la **tabla de síndromes y líderes** de un código lineal sobre $\\mathbb{F}_q$, calcula el síndrome de una palabra recibida y la corrige. Señala las clases en las que hay varios errores de peso mínimo, que son los casos en que la corrección puede fallar. Si el código es pequeño, enseña también las clases completas.`,
  },
  {
    title: "Cómo funciona",
    body: `Si se envía $c$ y llega $y=c+e$, el **síndrome** $s(y)=Hy^t$ es igual a $He^t$: solo depende del error.

Dos palabras tienen el mismo síndrome si y solo si se diferencian en una palabra del código, es decir, si están en la misma **clase**. Hay $q^{n-k}$ clases. En cada una se elige un elemento de peso mínimo, el **líder**, porque los errores con menos cambios son los más probables.

**Algoritmo:** calcular $s(y)$, buscar su líder $e$ y devolver $y-e$.

Si una clase tiene un elemento de peso $\\le\\lfloor(d-1)/2\\rfloor$, su líder es único: esos errores se corrigen siempre.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `Código $[4,2,2]_2$ con $H=\\begin{pmatrix}1&1&1&0\\\\1&0&0&1\\end{pmatrix}$. La tabla es:

- síndrome 00: líder 0000
- síndrome 11: líder 1000
- síndrome 10: líder 0100 (también valdría 0010)
- síndrome 01: líder 0001

Llega $y=1111$. Su síndrome es $(1+1+1,\\,1+1)=(1,0)$, el líder es 0100 y se devuelve $1111-0100=1011$.

Como la clase de 10 tiene dos líderes, no se sabe si falló la segunda o la tercera posición. Un error en la primera o en la cuarta sí se corrige siempre, aunque $d=2$ no garantice corregir ninguno.`,
  },
]
