// Especificidad de selectores CSS (Selectors Level 4) con desglose por componente, y la cascada entre varios
// selectores. Puro y sin framework.
//
// Reglas: un id suma a (1,0,0); una clase, un atributo o una pseudoclase, a (0,1,0); un tipo o un
// pseudoelemento, a (0,0,1); `*` y los combinadores no suman. `:is()`, `:not()` y `:has()` valen lo que su
// argumento más específico; `:where()` vale 0; `:nth-child(… of S)` suma una pseudoclase y el mayor de S.

export type Specificity = [number, number, number]
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Part = {
  text: string
  spec: Specificity
  // Por qué vale eso, cuando no es evidente (las pseudoclases funcionales).
  note?: string
}

export type SelectorResult = { selector: string; spec: Specificity; parts: Part[] }

const ZERO: Specificity = [0, 0, 0]
const add = (x: Specificity, y: Specificity): Specificity => [x[0] + y[0], x[1] + y[1], x[2] + y[2]]
export const compareSpecificity = (x: Specificity, y: Specificity) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
const max = (list: Specificity[]) => list.reduce((best, item) => (compareSpecificity(item, best) > 0 ? item : best), ZERO)
export const specificityText = (spec: Specificity) => `(${spec[0]}, ${spec[1]}, ${spec[2]})`

const MAX_LENGTH = 600
const MAX_DEPTH = 12

// Pseudoclases que valen el mayor de sus argumentos, y la que vale 0.
const TAKES_MAX = new Set([":is", ":not", ":has", ":matches", ":-webkit-any", ":-moz-any"])
// Pseudoclases con selector propio que suman una pseudoclase (0,1,0) más el argumento.
const PLUS_SELECTOR = new Set([":host", ":host-context"])
// Los pseudoelementos con la sintaxis antigua de un solo «:».
const LEGACY_PSEUDO_ELEMENTS = new Set([":before", ":after", ":first-line", ":first-letter"])
// Pseudoelementos funcionales cuyo argumento es un selector que también suma.
const ELEMENT_WITH_SELECTOR = new Set(["::slotted", "::cue", "::cue-region"])

// Un identificador CSS: letras, cifras, «-», «_», caracteres no ASCII y escapes (`\\31 ` o `\\#`).
const ESCAPE = String.raw`\\(?:[0-9a-fA-F]{1,6}\s?|[^\n])`
const IDENT = new RegExp(`^(?:-?(?:[A-Za-z_]|[^\\u0000-\\u007f]|${ESCAPE})(?:[\\w-]|[^\\u0000-\\u007f]|${ESCAPE})*|--(?:[\\w-]|[^\\u0000-\\u007f]|${ESCAPE})*)`)
const IDENT_CONTINUE = new RegExp(`^(?:[\\w-]|[^\\u0000-\\u007f]|${ESCAPE})+`)

class Failure {
  message: string
  constructor(message: string) {
    this.message = message
  }
}

// Parte por las comas de primer nivel (fuera de paréntesis, corchetes y comillas).
export function splitSelectorList(text: string): string[] {
  const parts: string[] = []
  let depth = 0
  let quote: string | null = null
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === "\\") {
      i++
      continue
    }
    if (quote) {
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === "(" || ch === "[") depth++
    else if (ch === ")" || ch === "]") depth--
    else if (ch === "," && depth === 0) {
      parts.push(text.slice(start, i))
      start = i + 1
    }
  }
  parts.push(text.slice(start))
  return parts.map((part) => part.trim())
}

// Cierra el paréntesis que se abrió en `open` y devuelve su posición.
function closingParen(text: string, open: number): number {
  let depth = 0
  let quote: string | null = null
  for (let i = open; i < text.length; i++) {
    const ch = text[i]
    if (ch === "\\") {
      i++
      continue
    }
    if (quote) {
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === "(") depth++
    else if (ch === ")" && --depth === 0) return i
  }
  throw new Failure("Falta cerrar un paréntesis.")
}

function closingBracket(text: string, open: number): number {
  let quote: string | null = null
  for (let i = open + 1; i < text.length; i++) {
    const ch = text[i]
    if (ch === "\\") {
      i++
      continue
    }
    if (quote) {
      if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === "]") return i
  }
  throw new Failure("Falta cerrar un corchete.")
}

// Especificidad de una lista de selectores (el mayor de todos) con su desglose.
function listSpecificity(text: string, depth: number, forgiving = false): { spec: Specificity; winner: string } {
  if (depth > MAX_DEPTH) throw new Failure("Hay demasiadas pseudoclases anidadas.")
  // `:is()` y `:where()` admiten una lista vacía (valen 0).
  if (forgiving && !text.trim()) return { spec: ZERO, winner: "" }
  const items = splitSelectorList(text)
  let best: Specificity = ZERO
  let winner = items[0] ?? ""
  for (const item of items) {
    const spec = complexSpecificity(item, depth).spec
    if (compareSpecificity(spec, best) > 0 || (best === ZERO && !winner)) {
      best = spec
      winner = item
    }
  }
  return { spec: best, winner }
}

function complexSpecificity(text: string, depth: number): { spec: Specificity; parts: Part[] } {
  const source = text.trim()
  if (!source) throw new Failure("Hay un selector vacío.")
  const parts: Part[] = []
  let total: Specificity = ZERO
  const push = (partText: string, spec: Specificity, note?: string) => {
    parts.push({ text: partText, spec, note })
    total = add(total, spec)
  }
  let i = 0
  let expectCompound = true
  while (i < source.length) {
    const ch = source[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if (ch === ">" || ch === "+" || ch === "~") {
      if (expectCompound && parts.length === 0 && depth === 0 && ch !== ">" && ch !== "+" && ch !== "~") throw new Failure(`Sobra «${ch}».`)
      i++
      expectCompound = true
      continue
    }
    if (ch === "|" && source[i + 1] === "|") {
      i += 2
      expectCompound = true
      continue
    }
    expectCompound = false
    if (ch === "#") {
      const match = IDENT_CONTINUE.exec(source.slice(i + 1))
      if (!match) throw new Failure("Un «#» tiene que ir seguido de un nombre.")
      push(`#${match[0]}`, [1, 0, 0])
      i += 1 + match[0].length
    } else if (ch === ".") {
      const match = IDENT.exec(source.slice(i + 1))
      if (!match) throw new Failure("Un «.» tiene que ir seguido del nombre de una clase.")
      push(`.${match[0]}`, [0, 1, 0])
      i += 1 + match[0].length
    } else if (ch === "[") {
      const end = closingBracket(source, i)
      push(source.slice(i, end + 1), [0, 1, 0])
      i = end + 1
    } else if (ch === "*") {
      push("*", ZERO, "el selector universal no suma")
      i++
    } else if (ch === "&") {
      push("&", ZERO, "el selector padre (CSS anidado) vale lo que el selector de fuera: se suma aparte")
      i++
    } else if (ch === ":") {
      const double = source[i + 1] === ":"
      const nameStart = i + (double ? 2 : 1)
      const match = IDENT.exec(source.slice(nameStart))
      if (!match) throw new Failure(`Un «${double ? "::" : ":"}» tiene que ir seguido de un nombre.`)
      const name = `${double ? "::" : ":"}${match[0].toLowerCase()}`
      let end = nameStart + match[0].length
      let argument: string | null = null
      if (source[end] === "(") {
        const close = closingParen(source, end)
        argument = source.slice(end + 1, close)
        end = close + 1
      }
      const whole = source.slice(i, end)
      i = end
      if (double) {
        if (argument != null && ELEMENT_WITH_SELECTOR.has(name)) {
          const inner = listSpecificity(argument, depth + 1)
          push(whole, add([0, 0, 1], inner.spec), `un pseudoelemento (0, 0, 1) más su argumento más específico, ${inner.winner}`)
        } else push(whole, [0, 0, 1], "un pseudoelemento suma como un tipo")
      } else if (LEGACY_PSEUDO_ELEMENTS.has(name)) {
        push(whole, [0, 0, 1], "con un solo «:» sigue siendo un pseudoelemento y suma como un tipo")
      } else if (argument != null && name === ":where") {
        listSpecificity(argument, depth + 1, true)
        push(whole, ZERO, ":where() vale siempre 0, sea cual sea su argumento")
      } else if (argument != null && TAKES_MAX.has(name)) {
        const inner = listSpecificity(argument, depth + 1, name === ":is" || name === ":matches")
        push(whole, inner.spec, `${name}() vale lo que su argumento más específico: ${inner.winner}`)
      } else if (argument != null && (name === ":nth-child" || name === ":nth-last-child")) {
        const of = /\sof\s/i.exec(argument)
        if (of) {
          const inner = listSpecificity(argument.slice(of.index + of[0].length), depth + 1)
          push(whole, add([0, 1, 0], inner.spec), `una pseudoclase (0, 1, 0) más el argumento más específico de «of», ${inner.winner}`)
        } else push(whole, [0, 1, 0])
      } else if (argument != null && PLUS_SELECTOR.has(name)) {
        const inner = listSpecificity(argument, depth + 1)
        push(whole, add([0, 1, 0], inner.spec), `una pseudoclase (0, 1, 0) más su argumento más específico, ${inner.winner}`)
      } else push(whole, [0, 1, 0])
    } else {
      const namespace = /^(?:(?:[A-Za-z_][\w-]*|\*)?\|)(?!\|)/.exec(source.slice(i))
      const rest = namespace ? source.slice(i + namespace[0].length) : source.slice(i)
      if (rest.startsWith("*")) {
        push(`${namespace?.[0] ?? ""}*`, ZERO, "el selector universal no suma")
        i += (namespace?.[0].length ?? 0) + 1
        continue
      }
      const match = IDENT.exec(rest)
      if (!match) throw new Failure(`No entiendo «${ch}» (posición ${i + 1}).`)
      push(`${namespace?.[0] ?? ""}${match[0]}`, [0, 0, 1])
      i += (namespace?.[0].length ?? 0) + match[0].length
    }
  }
  if (expectCompound && parts.length === 0) throw new Failure("Hay un selector vacío.")
  if (expectCompound) throw new Failure("El selector acaba en un combinador.")
  return { spec: total, parts }
}

export function selectorSpecificity(selector: string): Parsed<SelectorResult> {
  const text = selector.trim()
  if (text.length > MAX_LENGTH) return { ok: false, error: `El selector tiene más de ${MAX_LENGTH} caracteres.` }
  try {
    const { spec, parts } = complexSpecificity(text, 0)
    return { ok: true, value: { selector: text, spec, parts } }
  } catch (error) {
    if (error instanceof Failure) return { ok: false, error: error.message }
    throw error
  }
}

export type Entry = {
  // Posición en el texto (empieza en 1), para desempatar: a igualdad gana el último.
  order: number
  selector: string
  // Línea de origen del selector, que puede venir de una lista con comas.
  line: number
  important: boolean
  inline: boolean
  spec: Specificity
  parts: Part[]
}

export type Cascade = { entries: Entry[]; errors: { line: number; text: string; error: string }[]; ranking: Entry[]; winner: Entry | null; tie: boolean }

// Peso de cada entrada en la cascada: un selector normal, el estilo en línea, un selector `!important` y el
// estilo en línea `!important`.
const tier = (entry: Entry) => (entry.important ? (entry.inline ? 3 : 2) : entry.inline ? 1 : 0)

export function compareEntries(a: Entry, b: Entry): number {
  return tier(a) - tier(b) || compareSpecificity(a.spec, b.spec) || a.order - b.order
}

// Lee un selector por línea. Cada línea puede ser una lista con comas, acabar en `!important` o ser
// `@estilo` (el atributo `style` del elemento).
export function parseCascade(text: string): Cascade {
  const entries: Entry[] = []
  const errors: Cascade["errors"] = []
  const lines = text.replace(/\r\n?/g, "\n").split("\n")
  lines.forEach((raw, index) => {
    let line = raw.replace(/\/\*.*?\*\//g, "").trim()
    if (!line) return
    let important = false
    const flag = /\s*!\s*important\s*$/i.exec(line)
    if (flag) {
      important = true
      line = line.slice(0, flag.index).trim()
    }
    if (/^@(?:estilo|style|inline)\b/i.test(line)) {
      entries.push({ order: entries.length + 1, selector: "style=\"…\" (estilo en línea)", line: index + 1, important, inline: true, spec: ZERO, parts: [] })
      return
    }
    for (const item of splitSelectorList(line)) {
      const result = selectorSpecificity(item)
      if (!result.ok) {
        errors.push({ line: index + 1, text: item, error: result.error })
        continue
      }
      entries.push({ order: entries.length + 1, selector: result.value.selector, line: index + 1, important, inline: false, spec: result.value.spec, parts: result.value.parts })
    }
  })
  const ranking = [...entries].sort((a, b) => compareEntries(b, a))
  const winner = ranking[0] ?? null
  const runnerUp = ranking[1]
  const tie = winner != null && runnerUp != null && tier(winner) === tier(runnerUp) && compareSpecificity(winner.spec, runnerUp.spec) === 0
  return { entries, errors, ranking, winner, tie }
}

// Por qué gana la ganadora, en una frase.
export function explainWinner(cascade: Cascade): string {
  const { winner, ranking } = cascade
  if (!winner) return ""
  const second = ranking[1]
  if (!second) return "Es la única: sus declaraciones se aplican sin competencia."
  if (tier(winner) !== tier(second)) {
    if (winner.important && !second.important) return "Gana por llevar !important: la importancia se compara antes que la especificidad."
    if (winner.important && winner.inline) return "Gana el estilo en línea con !important."
    if (winner.inline) return "Gana el estilo en línea: va por encima de cualquier selector sin !important."
    return "Gana por llevar !important, que pasa por delante de las declaraciones normales."
  }
  if (compareSpecificity(winner.spec, second.spec) === 0) return `Empatan en ${specificityText(winner.spec)}: a igual especificidad gana la regla que va después en la hoja de estilos.`
  const level = winner.spec[0] !== second.spec[0] ? "ids" : winner.spec[1] !== second.spec[1] ? "clases, atributos y pseudoclases" : "tipos y pseudoelementos"
  return `Gana por tener más ${level}: se compara el primer componente, y solo si empata se pasa al siguiente.`
}
