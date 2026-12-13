import { normalizeForSearch } from "./pdf-search.ts"

// Palabras clave del buscador (#365, backend#157): abreviaturas, variantes y profesores que el admin
// añade a asignaturas, PDFs y cuestionarios. Mismas reglas que el back (recortar, sin vacías, sin
// duplicados ignorando mayúsculas y tildes, máximo 20 de 60 caracteres), que contesta 400 si se pasa.
export const MAX_KEYWORDS = 20
export const MAX_KEYWORD_LENGTH = 60

// Lo que separa palabras clave al escribir o pegar: coma, punto y coma o salto de línea.
const SEPARATORS = /[,;\n\r]+/

export const keywordKey = (keyword: string) => normalizeForSearch(keyword.trim())

// Palabras clave que salen de un texto escrito o pegado ("PyE, Estadística, Fulanito").
export function parseKeywords(input: string): string[] {
  return input
    .split(SEPARATORS)
    .map((part) => part.trim().replace(/\s+/g, " "))
    .filter(Boolean)
}

// Normaliza una lista como el back: recorta, descarta vacías y quita duplicados (la primera gana).
export function cleanKeywords(keywords: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const keyword of keywords.flatMap(parseKeywords)) {
    const key = keywordKey(keyword)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(keyword)
  }
  return out
}

export type AddKeywordsResult = {
  keywords: string[]
  // Texto que no se ha podido añadir (se avisa en el campo): demasiado largas o pasado el límite.
  tooLong: string[]
  overLimit: boolean
}

// Añade lo escrito a la lista. Las repetidas se ignoran; las demasiado largas y las que pasan del
// máximo no se añaden y se devuelven para avisar.
export function addKeywords(current: readonly string[], input: string): AddKeywordsResult {
  const keywords = [...current]
  const seen = new Set(keywords.map(keywordKey))
  const tooLong: string[] = []
  let overLimit = false
  for (const keyword of parseKeywords(input)) {
    const key = keywordKey(keyword)
    if (seen.has(key)) continue
    if (keyword.length > MAX_KEYWORD_LENGTH) {
      tooLong.push(keyword)
      continue
    }
    if (keywords.length >= MAX_KEYWORDS) {
      overLimit = true
      continue
    }
    seen.add(key)
    keywords.push(keyword)
  }
  return { keywords, tooLong, overLimit }
}

// Mensaje bajo el campo cuando `addKeywords` no ha podido añadir algo; null si todo entró.
export function addKeywordsProblem(result: AddKeywordsResult): string | null {
  if (result.tooLong.length > 0) return `Cada palabra clave puede tener hasta ${MAX_KEYWORD_LENGTH} caracteres.`
  if (result.overLimit) return `Máximo ${MAX_KEYWORDS} palabras clave.`
  return null
}
