// Lectura de números escritos a mano en las herramientas: decimales con coma o con punto, fracciones
// («1/3», «-3/4») y notación científica («1e-3»). Funciones puras, sin dependencias del framework (se
// prueban con `npm test`).

const PLAIN = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)([eE][+-]?\d+)?$/

function parsePlain(text: string): number | null {
  if (!PLAIN.test(text)) return null
  const value = Number(text.replace(",", "."))
  return Number.isFinite(value) ? value : null
}

// Devuelve `null` si el texto no es un número (vacío incluido). Admite espacios alrededor y un signo
// delante de la fracción entera: «- 1/2» no vale, «-1/2» sí.
export function parseNumber(input: string): number | null {
  const text = input.trim().replace(/−/g, "-")
  if (text === "") return null
  const slash = text.indexOf("/")
  if (slash === -1) return parsePlain(text)
  if (text.indexOf("/", slash + 1) !== -1) return null
  const numerator = parsePlain(text.slice(0, slash).trim())
  const denominator = parsePlain(text.slice(slash + 1).trim())
  if (numerator == null || denominator == null || denominator === 0) return null
  return numerator / denominator
}

export type NumberListResult = { values: number[]; invalid: string | null }

// Lista de datos separados por espacios, saltos de línea o punto y coma. La coma es la del decimal
// («1,5»), así que no separa: «1,2,3» se rechaza en vez de leerse mal.
export function parseNumberList(input: string): NumberListResult {
  const values: number[] = []
  for (const token of input.split(/[\s;]+/)) {
    if (token === "") continue
    const value = parseNumber(token)
    if (value == null) return { values, invalid: token }
    values.push(value)
  }
  return { values, invalid: null }
}
