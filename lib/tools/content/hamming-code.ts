import type { ToolSection } from "../registry.ts"

export const hammingCodeContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Construye el código de Hamming $\\mathcal{H}_q(r)$ para $q\\le9$ y longitud hasta 63, con su matriz de control y su generatriz. Codifica una información, le suma los errores que se pidan y la corrige; también corrige una palabra ya recibida. En el caso binario se puede usar el código **extendido**, que además detecta dos errores.

Para ver los bits de paridad colocados en las posiciones 1, 2, 4 y 8, como en Redes, usa la herramienta de [detección y corrección de errores](/herramientas/deteccion-y-correccion-de-errores).`,
  },
  {
    title: "Cómo funciona",
    body: `Un código corrige un error si $d\\ge3$, es decir, si en $H$ no hay columnas nulas ni proporcionales. Con $r$ filas caben como mucho

$$n=\\frac{q^r-1}{q-1}$$

columnas así, y el código de Hamming las usa todas: es un $[n,\\,n-r,\\,3]_q$. Aquí se toman los vectores cuya primera componente no nula es 1, en orden lexicográfico.

**Corregir.** Si el síndrome es 0, no hay error. Si es $\\lambda H_i$, se resta $\\lambda$ en la posición $i$.

**Perfecto.** Cada bola de radio 1 tiene $1+n(q-1)=q^r$ palabras, y hay $q^{n-r}$ bolas: llenan las $q^n$.

**Extendido binario.** Se añade un bit que hace par el peso, y $d$ pasa a 4. Si la última componente del síndrome es 1, ha habido un error y se corrige; si es 0 y el resto no es nulo, ha habido dos.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `En $\\mathcal{H}_2(3)$ las columnas de $H$ son los números del 1 al 7 en binario:

$$H=\\begin{pmatrix}0&0&0&1&1&1&1\\\\0&1&1&0&0&1&1\\\\1&0&1&0&1&0&1\\end{pmatrix}.$$

La información 1011 se codifica como 1011010. Si falla la quinta posición llega 1011110, y su síndrome es $(1,0,1)$, que es 5 en binario: la columna 5. Se cambia ese bit y se recupera la palabra.

$\\mathcal{H}_3(3)$ tiene longitud $(27-1)/2=13$ y dimensión 10: es un $[13,10,3]_3$.`,
  },
]
