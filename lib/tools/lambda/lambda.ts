// Cálculo lambda sin tipos: lectura de términos, definiciones con nombre, numerales de Church, variables libres
// y ligadas, reducción β en orden normal o aplicativo con α-conversión (capture-avoiding) y detección de la
// forma normal, de bucles exactos (Ω) y de crecimiento sin fin. Puro y sin framework.

export type Term = { t: "var"; name: string } | { t: "abs"; param: string; body: Term } | { t: "app"; fn: Term; arg: Term }
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const v = (name: string): Term => ({ t: "var", name })
export const abs = (param: string, body: Term): Term => ({ t: "abs", param, body })
export const app = (fn: Term, arg: Term): Term => ({ t: "app", fn, arg })

export const MAX_NUMERAL = 200
export const MAX_SOURCE = 800

// ───────────── Lectura ─────────────

type Token = { kind: "lambda" | "dot" | "open" | "close" | "var" | "const" | "num" | "eof"; text: string; pos: number }

function tokenize(source: string): Parsed<Token[]> {
  const tokens: Token[] = []
  let i = 0
  while (i < source.length) {
    const ch = source[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    const rest = source.slice(i)
    let match: RegExpExecArray | null
    if (ch === "λ" || ch === "\\") tokens.push({ kind: "lambda", text: ch, pos: i })
    else if (ch === ".") tokens.push({ kind: "dot", text: ch, pos: i })
    else if (ch === "(") tokens.push({ kind: "open", text: ch, pos: i })
    else if (ch === ")") tokens.push({ kind: "close", text: ch, pos: i })
    else if ((match = /^[a-z][0-9]*'*/.exec(rest))) {
      tokens.push({ kind: "var", text: match[0], pos: i })
      i += match[0].length
      continue
    } else if ((match = /^[A-Z][A-Za-z0-9_]*/.exec(rest))) {
      tokens.push({ kind: "const", text: match[0], pos: i })
      i += match[0].length
      continue
    } else if ((match = /^\d+/.exec(rest))) {
      tokens.push({ kind: "num", text: match[0], pos: i })
      i += match[0].length
      continue
    } else return { ok: false, error: `Posición ${i + 1}: no entiendo el carácter «${ch}».` }
    i++
  }
  tokens.push({ kind: "eof", text: "", pos: source.length })
  return { ok: true, value: tokens }
}

class Failure {
  message: string
  constructor(message: string) {
    this.message = message
  }
}

// Un nombre con mayúscula (SUCC, TRUE…) o un número se queda como `var` con este prefijo hasta resolverlo.
const CONST_PREFIX = "\u0000"

export const church = (n: number): Term => {
  let body: Term = v("x")
  for (let i = 0; i < n; i++) body = app(v("f"), body)
  return abs("f", abs("x", body))
}

// Términos con nombres sin resolver (constantes y numerales ya expandidos).
function parseRaw(source: string): Parsed<Term> {
  if (source.length > MAX_SOURCE) return { ok: false, error: `El término tiene más de ${MAX_SOURCE} caracteres.` }
  const lexed = tokenize(source)
  if (!lexed.ok) return lexed
  const tokens = lexed.value
  let pos = 0
  const peek = () => tokens[pos]
  const describe = (token: Token) => (token.kind === "eof" ? "el final" : `«${token.text}»`)
  const startsAtom = (token: Token) => ["var", "const", "num", "open", "lambda"].includes(token.kind)

  const parseTerm = (): Term => {
    if (peek().kind === "lambda") return parseAbs()
    let result = parseAtom()
    while (startsAtom(peek())) result = app(result, parseAtom())
    return result
  }
  const parseAbs = (): Term => {
    pos++
    const params: string[] = []
    while (peek().kind === "var") params.push(tokens[pos++].text)
    if (!params.length) throw new Failure(`Posición ${peek().pos + 1}: tras «λ» van las variables que se ligan (por ejemplo λx.x) y hay ${describe(peek())}.`)
    if (peek().kind !== "dot") throw new Failure(`Posición ${peek().pos + 1}: falta el «.» tras ${params.join(" ")} y hay ${describe(peek())}.`)
    pos++
    let body = parseTerm()
    for (let k = params.length - 1; k >= 0; k--) body = abs(params[k], body)
    return body
  }
  const parseAtom = (): Term => {
    const token = peek()
    if (token.kind === "var") {
      pos++
      return v(token.text)
    }
    if (token.kind === "const") {
      pos++
      return v(CONST_PREFIX + token.text)
    }
    if (token.kind === "num") {
      pos++
      const n = Number(token.text)
      if (n > MAX_NUMERAL) throw new Failure(`Posición ${token.pos + 1}: los numerales de Church llegan hasta ${MAX_NUMERAL}.`)
      return church(n)
    }
    if (token.kind === "open") {
      pos++
      const inner = parseTerm()
      if (peek().kind !== "close") throw new Failure(`Posición ${peek().pos + 1}: falta cerrar el paréntesis que se abrió en la posición ${token.pos + 1}.`)
      pos++
      return inner
    }
    if (token.kind === "lambda") return parseAbs()
    throw new Failure(`Posición ${token.pos + 1}: se esperaba un término y hay ${describe(token)}.`)
  }

  try {
    if (peek().kind === "eof") return { ok: false, error: "Escribe un término." }
    const term = parseTerm()
    if (peek().kind !== "eof") throw new Failure(`Posición ${peek().pos + 1}: sobra ${describe(peek())}.`)
    return { ok: true, value: term }
  } catch (error) {
    if (error instanceof Failure) return { ok: false, error: error.message }
    throw error
  }
}

// ───────────── Definiciones ─────────────

export const BUILTIN_SOURCES: [string, string][] = [
  ["I", "λx.x"],
  ["TRUE", "λx y.x"],
  ["FALSE", "λx y.y"],
  ["K", "λx y.x"],
  ["S", "λx y z.x z (y z)"],
  ["AND", "λp q.p q p"],
  ["OR", "λp q.p p q"],
  ["NOT", "λp a b.p b a"],
  ["IF", "λp a b.p a b"],
  ["ISZERO", "λn.n (λx.FALSE) TRUE"],
  ["SUCC", "λn f x.f (n f x)"],
  ["PLUS", "λm n f x.m f (n f x)"],
  ["MULT", "λm n f.m (n f)"],
  ["POW", "λm n.n m"],
  ["PRED", "λn f x.n (λg h.h (g f)) (λu.x) (λu.u)"],
  ["SUB", "λm n.n PRED m"],
  ["PAIR", "λx y f.f x y"],
  ["FST", "λp.p TRUE"],
  ["SND", "λp.p FALSE"],
  ["Y", "λf.(λx.f (x x)) (λx.f (x x))"],
  ["OMEGA", "(λx.x x) (λx.x x)"],
]

export type Definitions = { names: string[]; terms: Map<string, Term> }

// Líneas `NOMBRE = término`. Las del usuario van antes y pisan a las predefinidas.
export function parseDefinitions(text: string): Parsed<{ user: Map<string, Term>; userOrder: string[] }> {
  const user = new Map<string, Term>()
  const userOrder: string[] = []
  const lines = text.replace(/\r\n?/g, "\n").split("\n")
  for (const [index, raw] of lines.entries()) {
    const line = raw.replace(/#.*$/, "").trim()
    if (!line) continue
    const match = /^([A-Z][A-Za-z0-9_]*)\s*(?::=|=|≡|≜)\s*(.+)$/.exec(line)
    if (!match) return { ok: false, error: `Definición de la línea ${index + 1}: escribe NOMBRE = término (el nombre empieza por mayúscula).` }
    const term = parseRaw(match[2])
    if (!term.ok) return { ok: false, error: `Definición de ${match[1]} (línea ${index + 1}): ${term.error}` }
    if (!user.has(match[1])) userOrder.push(match[1])
    user.set(match[1], term.value)
    if (userOrder.length > 40) return { ok: false, error: "Hay demasiadas definiciones (el máximo es 40)." }
  }
  return { ok: true, value: { user, userOrder } }
}

type RawTable = Map<string, Term>

export function buildTable(userText: string): Parsed<{ raw: RawTable; userOrder: string[] }> {
  const user = parseDefinitions(userText)
  if (!user.ok) return user
  const raw: RawTable = new Map()
  for (const [name, source] of BUILTIN_SOURCES) {
    const parsed = parseRaw(source)
    if (!parsed.ok) throw new Error(`Definición predefinida ${name}: ${parsed.error}`)
    raw.set(name, parsed.value)
  }
  for (const [name, term] of user.value.user) raw.set(name, term)
  return { ok: true, value: { raw, userOrder: user.value.userOrder } }
}

// Sustituye los nombres por sus términos (recursivamente) y falla ante nombres sin definir o definiciones circulares.
export function resolve(term: Term, raw: RawTable): Parsed<Term> {
  const cache = new Map<string, Term>()
  const stack: string[] = []
  const walk = (t: Term): Term => {
    if (t.t === "var") {
      if (!t.name.startsWith(CONST_PREFIX)) return t
      const name = t.name.slice(1)
      const done = cache.get(name)
      if (done) return done
      const definition = raw.get(name)
      if (!definition) throw new Failure(`«${name}» no está definida. Defínela abajo (${name} = …) o usa una predefinida.`)
      if (stack.includes(name)) throw new Failure(`${[...stack.slice(stack.indexOf(name)), name].join(" → ")}: las definiciones no pueden ser circulares (para recursión usa el combinador Y).`)
      stack.push(name)
      const value = walk(definition)
      stack.pop()
      cache.set(name, value)
      return value
    }
    if (t.t === "abs") return abs(t.param, walk(t.body))
    return app(walk(t.fn), walk(t.arg))
  }
  try {
    return { ok: true, value: walk(term) }
  } catch (error) {
    if (error instanceof Failure) return { ok: false, error: error.message }
    throw error
  }
}

// Nombres de definiciones que aparecen en el término, directamente o a través de otras definiciones.
function usedNames(term: Term, raw: RawTable): Set<string> {
  const used = new Set<string>()
  const walk = (t: Term) => {
    if (t.t === "var") {
      if (!t.name.startsWith(CONST_PREFIX)) return
      const name = t.name.slice(1)
      if (used.has(name)) return
      used.add(name)
      const definition = raw.get(name)
      if (definition) walk(definition)
    } else if (t.t === "abs") walk(t.body)
    else {
      walk(t.fn)
      walk(t.arg)
    }
  }
  walk(term)
  return used
}

export function parseTerm(source: string, userDefinitions: string): Parsed<{ term: Term; raw: RawTable; userOrder: string[]; used: Set<string> }> {
  const table = buildTable(userDefinitions)
  if (!table.ok) return table
  const parsed = parseRaw(source)
  if (!parsed.ok) return parsed
  const resolved = resolve(parsed.value, table.value.raw)
  if (!resolved.ok) return resolved
  return { ok: true, value: { term: resolved.value, raw: table.value.raw, userOrder: table.value.userOrder, used: usedNames(parsed.value, table.value.raw) } }
}

// ───────────── Variables, tamaño, equivalencia ─────────────

export function freeVariables(term: Term): Set<string> {
  const free = new Set<string>()
  const bound = new Map<string, number>()
  const walk = (t: Term) => {
    if (t.t === "var") {
      if (!(bound.get(t.name) ?? 0)) free.add(t.name)
    } else if (t.t === "abs") {
      bound.set(t.param, (bound.get(t.param) ?? 0) + 1)
      walk(t.body)
      bound.set(t.param, (bound.get(t.param) ?? 1) - 1)
    } else {
      walk(t.fn)
      walk(t.arg)
    }
  }
  walk(term)
  return free
}

export function boundVariables(term: Term): string[] {
  const names: string[] = []
  const walk = (t: Term) => {
    if (t.t === "abs") {
      if (!names.includes(t.param)) names.push(t.param)
      walk(t.body)
    } else if (t.t === "app") {
      walk(t.fn)
      walk(t.arg)
    }
  }
  walk(term)
  return names
}

function allNames(term: Term, into: Set<string> = new Set()): Set<string> {
  if (term.t === "var") into.add(term.name)
  else if (term.t === "abs") {
    into.add(term.param)
    allNames(term.body, into)
  } else {
    allNames(term.fn, into)
    allNames(term.arg, into)
  }
  return into
}

export const size = (term: Term): number => (term.t === "var" ? 1 : term.t === "abs" ? 1 + size(term.body) : 1 + size(term.fn) + size(term.arg))

// Clave de la clase de α-equivalencia (índices de De Bruijn; las libres, por nombre).
export function key(term: Term, env: string[] = []): string {
  if (term.t === "var") {
    const at = env.lastIndexOf(term.name)
    return at >= 0 ? `#${env.length - 1 - at}` : `v:${term.name}`
  }
  if (term.t === "abs") return `L(${key(term.body, [...env, term.param])})`
  return `(${key(term.fn, env)} ${key(term.arg, env)})`
}

// Si es el numeral de Church n (λf.λx.fⁿ x), devuelve n.
export function churchValue(term: Term): number | null {
  if (term.t !== "abs" || term.body.t !== "abs") return null
  const [f, x] = [term.param, term.body.param]
  if (f === x) return null
  let body = term.body.body
  let n = 0
  while (body.t === "app" && body.fn.t === "var" && body.fn.name === f) {
    n++
    body = body.arg
  }
  return body.t === "var" && body.name === x ? n : null
}

// ───────────── Sustitución y reducción ─────────────

export type Alpha = { from: string; to: string }

function freshName(base: string, avoid: Set<string>): string {
  const stem = base.replace(/'+$/, "")
  let candidate = `${stem}'`
  while (avoid.has(candidate)) candidate += "'"
  return candidate
}

// t[x := value] sin captura: renombra (α) los parámetros que capturarían una variable libre de `value`.
export function substitute(t: Term, x: string, value: Term, alphas: Alpha[]): Term {
  const freeInValue = freeVariables(value)
  const go = (term: Term): Term => {
    if (term.t === "var") return term.name === x ? value : term
    if (term.t === "app") return app(go(term.fn), go(term.arg))
    if (term.param === x) return term
    if (!freeVariables(term.body).has(x)) return term
    if (!freeInValue.has(term.param)) return abs(term.param, go(term.body))
    const avoid = new Set([...freeInValue, ...allNames(term.body), x])
    const renamed = freshName(term.param, avoid)
    alphas.push({ from: term.param, to: renamed })
    const body = substitute(term.body, term.param, v(renamed), [])
    return abs(renamed, go(body))
  }
  return go(t)
}

export type Strategy = "normal" | "applicative"

function findRedex(term: Term, strategy: Strategy): Term | null {
  if (term.t === "var") return null
  if (term.t === "abs") return findRedex(term.body, strategy)
  const isRedex = term.fn.t === "abs"
  if (strategy === "normal") {
    if (isRedex) return term
    return findRedex(term.fn, strategy) ?? findRedex(term.arg, strategy)
  }
  return findRedex(term.fn, strategy) ?? findRedex(term.arg, strategy) ?? (isRedex ? term : null)
}

function replaceNode(term: Term, target: Term, replacement: Term): Term {
  if (term === target) return replacement
  if (term.t === "var") return term
  if (term.t === "abs") {
    const body = replaceNode(term.body, target, replacement)
    return body === term.body ? term : abs(term.param, body)
  }
  const fn = replaceNode(term.fn, target, replacement)
  const arg = fn === term.fn ? replaceNode(term.arg, target, replacement) : term.arg
  return fn === term.fn && arg === term.arg ? term : app(fn, arg)
}

export type Step = {
  term: Term
  // El redex (nodo `app`) que se contrae para pasar al siguiente término; `null` en el último.
  redex: Term | null
  // Qué se sustituyó y qué renombrados α hicieron falta (solo con redex).
  param?: string
  argument?: Term
  alphas: Alpha[]
}

export type Reduction = {
  steps: Step[]
  status: "normal" | "loop" | "limit" | "size"
  // En un bucle, el índice del paso en que ya apareció el término que se repite.
  loopTo?: number
}

export const MAX_STEPS = 1000
export const MAX_SIZE = 6000

export function reduce(term: Term, strategy: Strategy, maxSteps: number, maxSize = MAX_SIZE): Reduction {
  const steps: Step[] = []
  const seen = new Map<string, number>([[key(term), 0]])
  let current = term
  for (;;) {
    const redex = findRedex(current, strategy)
    if (!redex || redex.t !== "app" || redex.fn.t !== "abs") {
      steps.push({ term: current, redex: null, alphas: [] })
      return { steps, status: "normal" }
    }
    if (steps.length >= maxSteps) {
      steps.push({ term: current, redex: null, alphas: [] })
      return { steps, status: "limit" }
    }
    const alphas: Alpha[] = []
    const contracted = substitute(redex.fn.body, redex.fn.param, redex.arg, alphas)
    steps.push({ term: current, redex, param: redex.fn.param, argument: redex.arg, alphas })
    current = replaceNode(current, redex, contracted)
    if (size(current) > maxSize) {
      steps.push({ term: current, redex: null, alphas: [] })
      return { steps, status: "size" }
    }
    const id = key(current)
    const earlier = seen.get(id)
    if (earlier != null) {
      steps.push({ term: current, redex: null, alphas: [] })
      return { steps, status: "loop", loopTo: earlier }
    }
    seen.set(id, steps.length)
  }
}

// ───────────── Escritura ─────────────

export type Abbreviations = Map<string, string>

// Nombres con los que abreviar los subtérminos cerrados que coinciden (salvo α) con una definición.
export function abbreviations(raw: RawTable, userOrder: string[], only: Set<string> | null = null): Abbreviations {
  const table: Abbreviations = new Map()
  const names = [...userOrder, ...BUILTIN_SOURCES.map(([name]) => name).filter((name) => !userOrder.includes(name))]
  for (const name of names) {
    // Con `only`, solo las que el usuario ha escrito (o sus propias definiciones): `(λx y.x) y` no debe salir como «K y».
    if (only && !only.has(name) && !userOrder.includes(name)) continue
    const definition = raw.get(name)
    if (!definition) continue
    const resolved = resolve(definition, raw)
    if (!resolved.ok) continue
    const id = key(resolved.value)
    if (!table.has(id)) table.set(id, name)
  }
  return table
}

export const MARK_OPEN = "\u0001"
export const MARK_CLOSE = "\u0002"

// Texto del término con los paréntesis justos. Con `fold` se abrevian numerales y definiciones; `mark` rodea
// con MARK_OPEN/MARK_CLOSE el nodo indicado.
export function show(term: Term, options: { fold?: Abbreviations | null; mark?: Term | null } = {}): string {
  const { fold = null, mark = null } = options
  const name = (t: Term): string | null => {
    if (!fold || t.t === "var") return null
    const n = churchValue(t)
    if (n != null) return String(n)
    return fold.get(key(t)) ?? null
  }
  // `ctx`: 0 libre, 1 a la izquierda de una aplicación, 2 como argumento.
  const go = (t: Term, ctx: number): string => {
    let text: string
    const short = name(t)
    if (short != null) text = short
    else if (t.t === "var") text = t.name
    else if (t.t === "abs") {
      const params = [t.param]
      let body = t.body
      while (body.t === "abs" && body !== mark && name(body) == null) {
        params.push(body.param)
        body = body.body
      }
      text = `λ${params.join(" ")}.${go(body, 0)}`
      if (ctx > 0) text = `(${text})`
    } else {
      text = `${go(t.fn, 1)} ${go(t.arg, 2)}`
      if (ctx > 1) text = `(${text})`
    }
    return t === mark ? `${MARK_OPEN}${text}${MARK_CLOSE}` : text
  }
  return go(term, 0)
}
