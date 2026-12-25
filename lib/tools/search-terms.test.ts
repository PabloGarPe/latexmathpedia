import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { normalizeForSearch } from "../pdf-search.ts"
import { catalogSearch } from "./catalog.ts"
import { toolHref, toolShortTitle, TOOL_CATEGORY_LABELS, TOOL_GROUPS, TOOLS, type ToolCategory } from "./registry.ts"
import { toolIndex, toolKeywords } from "./search-index.ts"
import { TOOL_SEARCH_TERMS } from "./search-terms.ts"

const search = catalogSearch(
  TOOLS.map((tool) => ({ ...tool, title: toolShortTitle(tool.title), href: toolHref(tool.slug), keywords: toolKeywords(tool) })),
  [...TOOL_GROUPS],
  (Object.keys(TOOL_CATEGORY_LABELS) as ToolCategory[]).map((category) => ({ category, label: TOOL_CATEGORY_LABELS[category], description: "", block: "" })),
)
const slugs = (query: string) => search(query).hits.map((hit) => hit.tool.slug)

// Búsquedas de estudiante y las herramientas que valen como respuesta (basta una entre las tres primeras).
// Una búsqueda real que no encuentre lo suyo se añade aquí y se arregla con un término en `search-terms.ts`.
const QUERIES = `
como saber si una matriz es diagonalizable | autovalores-autovectores
diagonalizar matriz | autovalores-autovectores
diagonalizar | autovalores-autovectores
resolver sistema de ecuaciones | sistemas-de-ecuaciones
calcular inversa de una matriz | determinante-inversa-rango
matriz inversa | determinante-inversa-rango
derivada | derivacion-numerica derivacion-bajo-el-signo-integral calculadora-de-derivadas-con-pasos
integral | integracion-numerica funciones-simples-integral-de-lebesgue integrales-dobles-fubini
integral doble | integrales-dobles-fubini
calcular integral | integracion-numerica funciones-simples-integral-de-lebesgue integrales-dobles-fubini
resolver ecuacion diferencial | ecuaciones-primer-orden edo-lineal-coeficientes-constantes ecuaciones-diferenciales-numericas
edo | ecuaciones-primer-orden edo-lineal-coeficientes-constantes ecuaciones-diferenciales-numericas
valores propios | autovalores-autovectores
eigenvalues | autovalores-autovectores
campana de gauss | distribucion-normal
binomal | distribucion-binomial
simplx | metodo-simplex
fourrier | series-de-fourier
hamming | deteccion-y-correccion-de-errores
pasar de binario a decimal | conversor-de-bases
binario | conversor-de-bases
camino mas corto | caminos-minimos-dijkstra-floyd
dijkstra | caminos-minimos-dijkstra-floyd
tabla de verdad | tablas-de-verdad
test de hipotesis | contraste-hipotesis-media contraste-hipotesis-proporcion
p valor | contraste-hipotesis-media contraste-hipotesis-proporcion
comprobar si una funcion es continua | aplicaciones-continuas-homeomorfismos
compacto | topologias-de-la-recta-real
cambio de base | bases-coordenadas-cambio-de-base conversor-de-bases
subredes | calculadora-de-subredes
mascara de red | calculadora-de-subredes
rsa | rsa-claves-cifrado-y-descifrado mcd-extendido-inverso-modular
factorizar polinomio | polinomios-sobre-q-y-zp
raices de un polinomio | polinomios-sobre-q-y-zp raices-de-ecuaciones
newton | raices-de-ecuaciones interpolacion-polinomica
intervalo de confianza para la media | intervalo-confianza-media
calcular intervalo de confianza | intervalo-confianza-media intervalo-confianza-proporcion
xor | algebra-de-boole-karnaugh tablas-de-verdad
acid | serializabilidad-de-transacciones
joins | algebra-relacional zona-de-pruebas-sql
automata | simulador-automatas-finitos
regex | expresion-regular-a-automata afd-a-expresion-regular
latex | editor-latex
calcular determinante | determinante-inversa-rango
rango de una matriz | determinante-inversa-rango
como hacer gauss jordan | determinante-inversa-rango sistemas-de-ecuaciones
probabilidad de sacar 3 caras en 10 tiradas | distribucion-binomial
moneda | distribucion-binomial
desviacion estandar | estadistica-descriptiva
calcular la mediana | estadistica-descriptiva
standard deviation | estadistica-descriptiva
tabla de la normal | distribucion-normal
tipificar una variable | distribucion-normal
cuanta gente tengo que encuestar | tamano-de-muestra
comparar dos grupos | comparacion-dos-medias
anova | distribucion-f-fisher
linear regression | regresion-lineal
recta que mejor se ajusta a unos puntos | regresion-lineal minimos-cuadrados
ordenar numeros | algoritmos-de-ordenacion
quick sort | algoritmos-de-ordenacion
quicksrot | algoritmos-de-ordenacion
complejidad de un algoritmo | recurrencias-teorema-maestro algoritmos-de-ordenacion
buscar en un array ordenado | busqueda-lineal-y-binaria
arbol binario | arbol-avl recorridos-de-arboles
recorrer un arbol | recorridos-de-arboles
insertar en un arbol avl | arbol-avl
cola de prioridad | monticulo-binario
shortest path | caminos-minimos-dijkstra-floyd
dikstra | caminos-minimos-dijkstra-floyd
spanning tree | arbol-expansion-minimo-prim-kruskal
maximizar beneficio con restricciones | metodo-simplex metodo-grafico-programacion-lineal
optimizacion lineal | metodo-simplex metodo-grafico-programacion-lineal
resolver ecuaciones | sistemas-de-ecuaciones raices-de-ecuaciones
encontrar los ceros de una funcion | raices-de-ecuaciones
aproximar una funcion con un polinomio | interpolacion-polinomica
area bajo la curva | integracion-numerica
runge kuta | ecuaciones-diferenciales-numericas runge-kutta-paso-a-paso
dibujar campo de pendientes | isoclinas-y-campo-de-direcciones
puntos de equilibrio | retrato-de-fases-no-lineal clasificacion-campos-lineales-plano
variables separables | ecuaciones-primer-orden
maximo comun divisor | mcd-extendido-inverso-modular
congruencias lineales | teorema-chino-del-resto mcd-extendido-inverso-modular
irreducible pero no primo | irreducibles-primos-y-factorizacion-unica
dominio de factorizacion unica | irreducibles-primos-y-factorizacion-unica
factorizacion unica | irreducibles-primos-y-factorizacion-unica
elemento irreducible | irreducibles-primos-y-factorizacion-unica polinomios-sobre-q-y-zp
enteros gaussianos | anillos-zsqrtn-enteros-gaussianos
dominio euclideo | anillos-zsqrtn-enteros-gaussianos irreducibles-primos-y-factorizacion-unica
numeros complejos | cuaterniones-de-hamilton anillos-zsqrtn-enteros-gaussianos triangularizacion-schur-normales
permutaciones y combinaciones | calculadora-combinatoria
de cuantas formas puedo elegir | calculadora-combinatoria
convertir hexadecimal | conversor-de-bases
numeros negativos en binario | enteros-con-signo
floating point | ieee-754
simplificar funcion logica | algebra-de-boole-karnaugh
mapa de karnaug | algebra-de-boole-karnaugh
puertas logicas | puertas-cmos-pun-pdn algebra-de-boole-karnaugh
ley de ohm | circuitos-resistivos-thevenin-norton
direcciones ip | calculadora-de-subredes
round robin | planificacion-de-procesos
fallos de pagina | reemplazo-de-paginas memoria-virtual-paginacion-tlb
deadlock | algoritmo-del-banquero
practicar consultas sql | zona-de-pruebas-sql
tercera forma normal | normalizacion-dependencias-funcionales
minimizar un automata | minimizacion-afd
turing machine | maquina-de-turing
gramaticas | simplificacion-gramaticas-chomsky cyk-derivaciones-gramaticas
contraste de colores | contraste-de-colores-wcag
escribir formulas | editor-latex
es una topologia | topologias-en-conjuntos-finitos
distancia entre dos puntos | espacios-metricos-bolas-distancias
teorema de la convergencia dominada | convergencia-monotona-dominada-fatou
cambiar el orden de integracion | integrales-dobles-fubini
modelo relacional | algebra-relacional normalizacion-dependencias-funcionales
descomposicion lu | descomposicion-lu-cholesky-qr
ortogonalizar una base | gram-schmidt bases-coordenadas-cambio-de-base
cache | simulador-de-cache coherencia-de-cache-mesi
cuanto vale el determinante de una matriz 3x3 | determinante-inversa-rango
matriz traspuesta | determinante-inversa-rango triangularizacion-schur-normales operaciones-con-matrices-suma-producto-potencia
sistema compatible indeterminado | sistemas-de-ecuaciones
autovectroes | autovalores-autovectores
probabilidad de que salga cara | distribucion-binomial
percentil 95 de una normal | distribucion-normal
quartiles | estadistica-descriptiva
coeficiente de variacion | estadistica-descriptiva
error tipico de la media | intervalo-confianza-media
hipotesis nula y alternativa | contraste-hipotesis-media contraste-hipotesis-proporcion
correlacion entre dos variables | regresion-lineal
chi cuadrado de independencia | contraste-independencia
problema de optimizacion con restricciones | metodo-simplex metodo-grafico-programacion-lineal
precio sombra | problema-dual
camino minimo en un grafo | caminos-minimos-dijkstra-floyd
kruskall | arbol-expansion-minimo-prim-kruskal
ford fulkerson | flujo-maximo-ford-fulkerson
diagrama pert | camino-critico-cpm-pert
rotacion doble a la izquierda | arbol-avl
colisiones en tabla hash | tablas-hash
bubblesort | algoritmos-de-ordenacion
O(n log n) | recurrencias-teorema-maestro
metodo de newton raphson | raices-de-ecuaciones
biseccion | raices-de-ecuaciones
regla de simpson | integracion-numerica
polinomio interpolador de lagrange | interpolacion-polinomica
esplines cubicos | interpolacion-polinomica
ecuacion diferencial lineal de segundo orden | edo-lineal-coeficientes-constantes
factor integrante | ecuaciones-primer-orden
diagrama de fases | clasificacion-campos-lineales-plano retrato-de-fases-no-lineal
decimal a octal | conversor-de-bases
suma en complemento a dos | enteros-con-signo alu-y-sumador-de-n-bits
como se guarda un float | ieee-754
karnaugh de 4 variables | algebra-de-boole-karnaugh
broadcast de una red | calculadora-de-subredes
handshake | tcp-conexion-y-ventana-deslizante
sjf | planificacion-de-procesos
interbloqueos | algoritmo-del-banquero
inner join | algebra-relacional zona-de-pruebas-sql
claves candidatas | normalizacion-dependencias-funcionales
lectura sucia | serializabilidad-de-transacciones
convertir un afnd en afd | simulador-automatas-finitos
palindromos | automata-de-pila
arbol de derivacion | cyk-derivaciones-gramaticas
variaciones con repeticion | calculadora-combinatoria
factorial | calculadora-combinatoria
coloracion de grafos | grafos-coloreado-bipartito
tautologia | tablas-de-verdad
clases de equivalencia | relaciones-de-equivalencia
inverso modulo n | mcd-extendido-inverso-modular
divisores de cero | anillo-zn-unidades-ideales
accesibilidad web | contraste-de-colores-wcag
ecuaciones en latex | editor-latex
espacio de hausdorff | topologias-en-conjuntos-finitos
puntos de acumulacion | interior-clausura-frontera
bola abierta | espacios-metricos-bolas-distancias
conjunto de cantor | medida-de-lebesgue
desarrollo de fourier de una funcion | series-de-fourier
desigualdad de holder | espacios-lp-holder-minkowski
cuerpo de galois | cuerpos-finitos-polinomios-primitivos
polinomio primitivo | cuerpos-finitos-polinomios-primitivos
cifrado cesar | cifrados-clasicos
descifrar vigenere sin clave | criptoanalisis-frecuencias-kasiski cifrados-clasicos
analisis de frecuencias | criptoanalisis-frecuencias-kasiski
raiz primitiva modulo p | orden-y-raices-primitivas-modulo-n
orden de un elemento modulo n | orden-y-raices-primitivas-modulo-n
diffie hellman | diffie-hellman-y-elgamal
man in the middle | diffie-hellman-y-elgamal
elgamal | diffie-hellman-y-elgamal
logaritmo discreto | logaritmo-discreto
baby step giant step | logaritmo-discreto
miller rabin | tests-de-primalidad-miller-rabin
saber si un numero es primo | tests-de-primalidad-miller-rabin
numeros de carmichael | tests-de-primalidad-miller-rabin
calcular la clave privada de rsa | rsa-claves-cifrado-y-descifrado
descifrar rsa | rsa-claves-cifrado-y-descifrado
factorizar un numero grande | factorizacion-de-enteros-fermat-pollard
rho de pollard | factorizacion-de-enteros-fermat-pollard logaritmo-discreto
firma digital | firma-digital-rsa
verificar una firma | firma-digital-rsa
distancia de hamming | distancia-de-hamming-codigos-bloque-isbn
comprobar isbn | distancia-de-hamming-codigos-bloque-isbn
matriz generatriz | codigos-lineales-matriz-generatriz-y-control
matriz de control de un codigo | codigos-lineales-matriz-generatriz-y-control descodificacion-por-sindrome-y-lider
identidad de macwilliams | codigos-lineales-matriz-generatriz-y-control
tabla de sindromes | descodificacion-por-sindrome-y-lider
codigo de hamming | codigos-de-hamming-sobre-cuerpos-finitos deteccion-y-correccion-de-errores
codigo de golay | codigos-de-golay
codigos ciclicos | codigos-ciclicos-polinomio-generador
polinomio generador | codigos-ciclicos-polinomio-generador
reed solomon | codigos-bch-y-reed-solomon
codigo bch | codigos-bch-y-reed-solomon
maquina enigma | maquina-enigma
one time pad | one-time-pad-secreto-perfecto
lfsr | registros-lfsr-postulados-golomb berlekamp-massey-complejidad-lineal
postulados de golomb | registros-lfsr-postulados-golomb
numeros pseudoaleatorios | generadores-pseudoaleatorios-rc4-chacha20
cifrado des | des-y-3des-paso-a-paso
como funciona aes | aes-paso-a-paso
cifrado cbc | modos-de-operacion-ecb-cbc-ctr mac-y-cifrado-autenticado
calcular sha256 | funciones-resumen-hash-hmac
hash de una contraseña | funciones-resumen-hash-hmac
hmac | funciones-resumen-hash-hmac
paradoja del cumpleaños | paradoja-del-cumpleanos-colisiones
`

suite("términos de búsqueda de las herramientas (#582)", () => {
  test("cada herramienta sale entre las tres primeras con lo que escribiría quien la busca", () => {
    const failed = QUERIES.trim().split("\n").flatMap((line) => {
      const [query, answer] = line.split("|").map((part) => part.trim())
      const expected = answer.split(/\s+/)
      for (const slug of expected) assert.ok(TOOLS.some((tool) => tool.slug === slug), slug)
      const found = slugs(query).slice(0, 3)
      return found.some((slug) => expected.includes(slug)) ? [] : [`${query} → ${found.join(", ") || "nada"}`]
    })
    assert.deepEqual(failed, [])
  })

  test("lo que no tenemos no da nada", () => {
    for (const query of ["maxwell", "receta de tortilla", "transformada de laplace"]) assert.deepEqual(slugs(query), [], query)
  })

  test("cada frase encuentra su herramienta", () => {
    for (const tool of TOOLS) {
      for (const term of TOOL_SEARCH_TERMS[tool.slug]) assert.ok(slugs(term).includes(tool.slug), `${tool.slug}: ${term}`)
    }
  })

  test("sin repetir las del registro ni entre sí, y al menos dos por herramienta", () => {
    for (const tool of TOOLS) {
      const own = tool.keywords.map(normalizeForSearch)
      const terms = TOOL_SEARCH_TERMS[tool.slug].map(normalizeForSearch)
      assert.deepEqual(terms.filter((term, i) => own.includes(term) || terms.indexOf(term) !== i), [], tool.slug)
      assert.ok(TOOL_SEARCH_TERMS[tool.slug].length >= 2, tool.slug)
    }
  })

  test("el índice que va al navegador no lleva el texto de las herramientas", () => {
    const index = toolIndex()
    assert.equal(index.length, TOOLS.length)
    assert.deepEqual(Object.keys(index[0]).sort(), ["area", "href", "keywords", "subjectIds", "summary", "title"])
  })
})
