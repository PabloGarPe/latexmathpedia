import type { ToolSection } from "../registry.ts"

export const cryptanalysisContent: ToolSection[] = [
  {
    title: "Qué calcula",
    body: `Recupera la clave de los cifrados clásicos sin conocerla:

- **César y afín**, por **frecuencias**: prueba todas las claves y las ordena por el parecido con el castellano.
- **Vigenère**, con el **método de Kasiski**: repeticiones, distancias, índice de coincidencia, longitud de la clave y cada letra por separado.
- **Hill**, con un **texto en claro conocido**: resuelve el sistema lineal y da la matriz.

El texto cifrado que sale de ejemplo es de los apuntes, y puedes pegar el tuyo.`,
  },
  {
    title: "Cómo funciona",
    body: `**Frecuencias.** En castellano la E y la A son un 13 % de las letras cada una, seguidas de la O y la S. Un cifrado que cambia siempre cada letra por la misma conserva esas frecuencias. Para medir el parecido se usa $\\chi^2=\\sum(\\text{observado}-\\text{esperado})^2/\\text{esperado}$.

**Kasiski.** Si un trozo repetido del mensaje coincide con el mismo trozo de la clave, se cifra igual. Las distancias entre repeticiones son entonces múltiplos de la longitud $r$ de la clave, y su máximo común divisor la descubre. Lo confirma el **índice de coincidencia**, $\\sum f_i(f_i-1)/(n(n-1))$, que vale unos $0{,}077$ en castellano y $1/27\\approx0{,}037$ en un texto al azar. Con $r$, las letras $1,1+r,1+2r\\dots$ forman un cifrado de César.

**Hill.** Como $C=k\\cdot M$, con $n$ bloques conocidos que formen una matriz $M$ inversible, $k=C\\cdot M^{-1}$.`,
  },
  {
    title: "Ejemplo resuelto",
    body: `**Afín.** En el criptograma de ejemplo las letras más repetidas son la N y la F. Suponiendo que E pasa a N y A pasa a F, $13=4a+b$ y $5=b$: sale $4a\\equiv8\\pmod{27}$, $a=2$ y $b=5$, y el texto empieza por «EL GRAN PEZ SE MOVÍA».

**Vigenère.** En el de los apuntes, «HASE» se repite a 156 letras y «VSUE», a 32. $\\operatorname{mcd}(156,32)=4$, así que la clave tiene 4 letras; por frecuencias sale ABER.

**Hill.** De «EN UN LUGAR DE LA MANCHA DE CUYO NO» y su cifrado, con bloques de 3, sale

$$k=\\begin{pmatrix}2&3&4\\\\5&5&6\\\\7&8&9\\end{pmatrix}.$$`,
  },
]
