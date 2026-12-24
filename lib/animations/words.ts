// Cuentas de las curiosidades con palabras: el corrector (#744), el zip (#745) y el chatbot de juguete (#746).
import { editDistance } from "../tools/algorithms/dynamic.ts"
import { huffman, type HuffmanNode } from "../tools/algorithms/greedy.ts"
import { seededRandom } from "../random.ts"

export type Change = { word: string; at: number; text: string }
// La palabra después de cada cambio, de izquierda a derecha.
export function morph(from: string, to: string): Change[] {
  let [word, at] = [from, 0]
  const list: Change[] = [{ word, at: -1, text: "Como la has escrito" }]
  for (const { op, from: old, to: fresh } of editDistance(from, to).operations) {
    if (op !== "igual") {
      word = word.slice(0, at) + fresh + word.slice(at + old.length)
      list.push({ word, at: op === "borrar" ? -1 : at, text: op === "sustituir" ? `Cambiar «${old}» por «${fresh}»` : op === "borrar" ? `Quitar «${old}»` : `Meter «${fresh}»` })
    }
    at += fresh.length
  }
  return list
}
// Las casillas por las que pasa el camino más barato, desde la esquina de arriba.
export function cheapestPath(from: string, to: string): [number, number][] {
  let [i, j] = [0, 0]
  return [[0, 0], ...editDistance(from, to).operations.map(({ op }): [number, number] => { if (op !== "insertar") i++; if (op !== "borrar") j++; return [i, j] })]
}

export const DICTIONARY = "agua ahora ahí algo amigo amor animal año aquí árbol arte ayer azul baile barco bien blanco boca bosque botella brazo buena bueno burro caballo cabeza cada café caja calle calor cama camino campo canción cara carta casa casi causa cena cerca cerdo cielo ciento cinco ciudad clase coche cocina color comer comida como copa corazón correr corto cosa costa crecer cuando cuatro cuenta cuerpo dedo deporte derecha desde día diente dinero doble dormir dos dulce edad ejemplo empezar enero entre escribir escuela espejo estrella examen fácil familia feliz fiesta flor forma frío fruta fuego fuerte gato gente grande guerra guitarra haber había hablar hacer hambre hasta hermano hermana hielo hierba hija hijo historia hoja hola hombre hora hoy huevo idea igual isla jardín joven juego jugar lago largo leche leer lengua letra libro limón lluvia lobo luna luz llave llegar llevar madera madre mano mañana mapa mar mesa miedo mitad móvil mucho mujer mundo música nariz nieve niña niño noche nombre norte nube nuevo número ojo oro oveja padre pájaro palabra pan papel pared parte paseo pata patata pato pelo pelota perro pescado piedra pierna playa plato probabilidad problema pueblo puerta queso quizá radio ratón razón regla reloj río ropa rosa rueda sal salir sangre semana silla sitio sobre sol sombra sueño suerte tarde teatro tiempo tierra tigre tomate torre trabajo tren triste uva vaca vaso vela ventana verano verdad verde viaje vida viento vino vivir voz zapato zorro".split(" ")
export const suggest = (word: string, count: number) =>
  DICTIONARY.map((one) => ({ word: one, distance: editDistance(word, one).distance }))
    .sort((a, b) => a.distance - b.distance || Math.abs(a.word.length - word.length) - Math.abs(b.word.length - word.length))
    .slice(0, count)

// Trozos de un texto: letras sueltas o copias de algo que ya ha salido (lo que hace un zip antes de Huffman).
export type Piece = { text: string; back: number }
export const SHORTEST_COPY = 4
export function pieces(text: string): Piece[] {
  const list: Piece[] = []
  for (let i = 0; i < text.length; ) {
    let [best, back] = [0, 0]
    for (let from = 0; from < i; from++) {
      let size = 0
      while (i + size < text.length && text[from + size] === text[i + size]) size++
      if (size >= best) [best, back] = [size, i - from]
    }
    const size = best >= SHORTEST_COPY ? best : 1
    list.push({ text: text.slice(i, i + size), back: size > 1 ? back : 0 })
    i += size
  }
  return list
}
export const unpack = (list: Piece[]) => list.reduce((text, { text: piece, back }) => {
  if (!back) return text + piece
  for (let k = 0; k < piece.length; k++) text += text[text.length - back]
  return text
}, "")

export type Leaf = { x: number; depth: number; id: number; symbol: string | null; weight: number; children: [number, number] | null }
export const countLetters = (text: string) => {
  const counts = new Map<string, number>()
  for (const letter of text) counts.set(letter, (counts.get(letter) ?? 0) + 1)
  return [...counts].map(([symbol, weight]) => ({ symbol, weight })).sort((a, b) => b.weight - a.weight || a.symbol.localeCompare(b.symbol))
}
// El árbol de Huffman colocado: las hojas en fila y cada unión centrada sobre las suyas.
export function treeOf(text: string) {
  const letters = countLetters(text)
  const { codes, root, cost } = huffman(letters)
  const nodes: Leaf[] = []
  let next = 0
  const place = (node: HuffmanNode, depth: number): number => {
    const children = node.left && node.right ? [place(node.right, depth + 1), place(node.left, depth + 1)] : null
    const x = children ? (children[0] + children[1]) / 2 : next++
    nodes.push({ x, depth, id: node.id, symbol: node.symbol, weight: node.weight, children: node.left && node.right ? [node.right.id, node.left.id] : null })
    return x
  }
  place(root, 0)
  return { letters, codes, bits: cost, nodes, depth: Math.max(...nodes.map((node) => node.depth)), leaves: next, unions: letters.length - 1 }
}

// Tres ficheros de unos mil bytes y lo que ocupan al comprimirlos una y otra vez (DEFLATE, comprobado en el test con zlib).
const QUIXOTE = "En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo de los de lanza en astillero, adarga antigua, rocín flaco y galgo corredor. Una olla de algo más vaca que carnero, salpicón las más noches, duelos y quebrantos los sábados, lantejas los viernes, algún palomino de añadidura los domingos, consumían las tres partes de su hacienda. El resto della concluían sayo de velarte, calzas de velludo para las fiestas, con sus pantuflos de lo mesmo, y los días de entresemana se honraba con su vellorí de lo más fino. Tenía en su casa una ama que pasaba de los cuarenta y una sobrina que no llegaba a los veinte, y un mozo de campo y plaza que así ensillaba el rocín como tomaba la podadera. Frisaba la edad de nuestro hidalgo con los cincuenta años; era de complexión recia, seco de carnes, enjuto de rostro, gran madrugador y amigo de la caza."
export const FILES = {
  risa: Array.from("ja".repeat(450), (letter) => letter.charCodeAt(0)),
  quijote: Array.from(QUIXOTE, (letter) => letter.charCodeAt(0)),
  azar: (() => { const random = seededRandom(6); return Array.from({ length: 900 }, () => Math.floor(random() * 256)) })(),
}
export type FileId = keyof typeof FILES
export const PASSES = 4
export const SIZES: Record<FileId, number[]> = { risa: [900, 12, 14, 16, 19], quijote: [885, 473, 478, 483, 488], azar: [900, 905, 910, 915, 920] }

// El chatbot: cuenta qué palabra viene detrás de cuáles en estas frases, y nada más.
export const PHRASES = `el gato duerme en el sofá
el gato duerme en la cama
el gato come pescado
el gato mira la luna
el gato persigue al ratón
el perro duerme en el jardín
el perro come en la cocina
el perro persigue al gato
el perro ladra a la luna
la luna brilla en el cielo
la luna brilla en la noche
la niña mira la luna
la niña come pan en la cocina
la niña duerme en la cama
la niña lee un libro en el jardín
el ratón come queso en la cocina
el ratón duerme en el jardín
el pájaro canta en el jardín
el pájaro come pan
un gato mira al pájaro
un perro mira al gato
el libro habla de un gato
el libro habla de la luna
un ratón lee un libro en la cama`.split("\n")
export const STOP = "."
export type Option = { word: string; chance: number }
// Lo que ha venido detrás de las últimas `memory` palabras; si nunca se han visto juntas, se mira una menos.
export function nextWords(history: string[], memory: number): Option[] {
  for (let size = Math.min(memory, history.length); size >= 0; size--) {
    const counts = new Map<string, number>()
    const end = history.slice(history.length - size)
    for (const phrase of PHRASES) {
      const words = [...phrase.split(" "), STOP]
      words.forEach((word, i) => {
        if (i >= size && (size > 0 || i === 0) && end.every((one, k) => words[i - size + k] === one)) counts.set(word, (counts.get(word) ?? 0) + 1)
      })
    }
    const total = [...counts.values()].reduce((a, b) => a + b, 0)
    if (total) return [...counts].map(([word, count]) => ({ word, chance: count / total })).sort((a, b) => b.chance - a.chance || a.word.localeCompare(b.word))
  }
  return []
}
// La temperatura: por debajo de 1 exagera las diferencias, por encima las borra.
export function heat(options: Option[], temperature: number): Option[] {
  const top = Math.max(...options.map(({ chance }) => chance))
  const raw = options.map(({ chance }) => (chance / top) ** (1 / temperature))
  const total = raw.reduce((a, b) => a + b, 0)
  return options.map(({ word }, i) => ({ word, chance: raw[i] / total }))
}
// Como en un modelo de verdad, ninguna palabra es del todo imposible: las que nunca han venido detrás llevan una pizca.
const VOCABULARY = [...new Set(PHRASES.flatMap((phrase) => phrase.split(" ")))]
const PINCH = 0.002
export const withEveryWord = (options: Option[]): Option[] => {
  const rest = VOCABULARY.filter((word) => !options.some((one) => one.word === word))
  return [...options.map(({ word, chance }) => ({ word, chance: chance * (1 - PINCH * rest.length) })), ...rest.map((word) => ({ word, chance: PINCH }))]
}
export function draw(options: Option[], roll: number): string {
  let left = roll
  for (const { word, chance } of options) if ((left -= chance) < 0) return word
  return options[options.length - 1].word
}
export const LONGEST = 12
export function write(seed: number, memory: number, temperature: number, start: string[] = [], anyWord = false): string[] {
  const random = seededRandom(seed)
  const words = [...start]
  while (words.length < LONGEST) {
    const seen = nextWords(words, memory)
    const word = draw(heat(anyWord ? withEveryWord(seen) : seen, temperature), random())
    if (word === STOP) break
    words.push(word)
  }
  return words
}
export const isCopy = (words: string[]) => PHRASES.includes(words.join(" "))
