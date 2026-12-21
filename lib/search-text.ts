import { stemmer } from "@orama/stemmers/spanish"
import { normalizeForSearch } from "./pdf-search.ts"

// Del texto a las palabras que se buscan (#582): partir, quitar las que no dicen nada y reducir a la raíz.

export type Word = { text: string; start: number; end: number }

// Las palabras de un texto, sin tildes ni mayúsculas y con su sitio en el original (para resaltarlas).
export function wordsOf(text: string): Word[] {
  return [...normalizeForSearch(text).matchAll(/[\p{L}\p{N}]+/gu)].map((match) => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }))
}

export const tokenize = (text: string): string[] => wordsOf(text).map((word) => word.text)

// Palabras que no ayudan a elegir: artículos, preposiciones y lo que se escribe al pedir algo («cómo
// calcular…»). Ya normalizadas. Las que sí distinguen algo (ordenar,
// convertir; «cálculo», que es una asignatura) no van aquí.
const EMPTY_WORDS = new Set(
  (
    "a al ante con cual cuales cuando cuanta cuantas cuanto cuantos de del desde donde e el ella en entre es esta estan este esto hasta hay " +
    "la las le lo los me mi mis muy ni no nos o para pero por porque que se segun ser si sin sobre son su sus tan te tu tus u un una uno unos unas y ya " +
    "calcula calcular comprobar como conseguir consigo determinar dibujar dame encontrar hace hacer hago hallar halla necesito obtener pasar puede puedo queremos quiero " +
    "resolver saber sacar se tener tengo tiene ver " +
    "calculadora herramienta online gratis " +
    "how of the to"
  ).split(" "),
)

// Las palabras que se buscan. Si todas son vacías («cómo calcular»), se dejan: algo hay que buscar.
export function queryWords(query: string): string[] {
  const words = [...new Set(tokenize(query))]
  const useful = words.filter((word) => !EMPTY_WORDS.has(word))
  return useful.length > 0 ? useful : words
}

// Raíz de una palabra ya normalizada: «diagonalizar», «diagonalizable» y «diagonalizacion» dan lo mismo.
// Snowball necesita la tilde de «-ión» para quitar «-ación», y no une «matriz» con «matrices» (z → c).
export function stem(word: string): string {
  if (word.length < 4 || /\d/.test(word)) return word
  return normalizeForSearch(stemmer(word.replace(/ion$/, "ión"))).replace(/c$/, "z")
}
