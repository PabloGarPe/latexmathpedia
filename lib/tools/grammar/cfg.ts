// Gramáticas independientes del contexto: lectura, limpieza (símbolos no generadores e inaccesibles), eliminación de
// producciones ε y unitarias, forma normal de Chomsky, CYK y derivaciones con su árbol. Puro y sin framework.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

// Una producción: lado izquierdo y lado derecho como lista de símbolos (vacía = ε).
export type Production = { lhs: string; rhs: string[] }

export type Grammar = {
  start: string
  // En orden de aparición (el símbolo inicial primero).
  nonterminals: string[]
  terminals: string[]
  productions: Production[]
}

export const MAX_PRODUCTIONS = 120
export const MAX_WORD = 40
const MAX_LINES = 200
const EPSILON = new Set(["ε", "eps", "epsilon", "λ", "lambda"])

// Un no terminal es una letra mayúscula con dígitos o apóstrofes detrás (S, A1, S'); todo lo demás es un terminal
// de un carácter. Los espacios separan, aunque no hacen falta: «aSb» es a, S, b.
export function tokenizeSymbols(text: string): string[] {
  const symbols: string[] = []
  let rest = text.trim()
  while (rest !== "") {
    const match = /^\p{Lu}[0-9'′]*/u.exec(rest)
    if (match) {
      symbols.push(match[0].replace("′", "'"))
      rest = rest.slice(match[0].length).trimStart()
    } else {
      const first = Array.from(rest)[0]
      symbols.push(first)
      rest = rest.slice(first.length).trimStart()
    }
  }
  return symbols
}

const isNonterminalName = (symbol: string) => /^\p{Lu}[0-9'′]*$/u.test(symbol)

// Cada línea: `S -> aSb | ε`. El símbolo inicial es el de la primera línea. Las líneas en blanco y las que empiezan
// por # se ignoran, y una misma cabeza puede aparecer en varias líneas.
export function parseGrammar(text: string): Parsed<Grammar> {
  const lines = text.split(/\r?\n/)
  if (lines.length > MAX_LINES) return { ok: false, error: `Demasiadas líneas (máximo ${MAX_LINES}).` }
  const productions: Production[] = []
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const parts = line.split(/->|→|::=|=>/)
    if (parts.length !== 2) return { ok: false, error: `Línea ${index + 1}: usa el formato «S -> aSb | ε».` }
    const lhs = parts[0].trim()
    if (!isNonterminalName(lhs)) return { ok: false, error: `Línea ${index + 1}: la parte izquierda («${lhs}») tiene que ser un no terminal: una letra mayúscula, como S o A1.` }
    for (const alternative of parts[1].split("|")) {
      const body = alternative.trim()
      if (body === "") return { ok: false, error: `Línea ${index + 1}: hay una alternativa vacía; para la palabra vacía escribe ε.` }
      const rhs = EPSILON.has(body.toLowerCase()) ? [] : tokenizeSymbols(body)
      if (!productions.some((p) => p.lhs === lhs && p.rhs.join("\u0000") === rhs.join("\u0000"))) productions.push({ lhs, rhs })
    }
  }
  if (productions.length === 0) return { ok: false, error: "Escribe al menos una producción." }
  if (productions.length > MAX_PRODUCTIONS) return { ok: false, error: `Demasiadas producciones (máximo ${MAX_PRODUCTIONS}).` }
  return { ok: true, value: buildGrammar(productions[0].lhs, productions) }
}

function buildGrammar(start: string, productions: Production[]): Grammar {
  // Son no terminales los que aparecen a la izquierda de alguna producción y los que tienen forma de no terminal.
  const heads = new Set([start, ...productions.map((p) => p.lhs)])
  const nonterminals = [start]
  const terminals: string[] = []
  const add = (symbol: string) => {
    if (heads.has(symbol) || isNonterminalName(symbol)) {
      if (!nonterminals.includes(symbol)) nonterminals.push(symbol)
    } else if (!terminals.includes(symbol)) terminals.push(symbol)
  }
  for (const p of productions) {
    add(p.lhs)
    p.rhs.forEach(add)
  }
  return { start, nonterminals, terminals, productions }
}

export const isNonterminal = (grammar: Grammar, symbol: string) => grammar.nonterminals.includes(symbol)

export function rhsText(rhs: string[]): string {
  if (rhs.length === 0) return "ε"
  return rhs.every((symbol) => Array.from(symbol).length === 1) ? rhs.join("") : rhs.join(" ")
}
export const productionText = (p: Production) => `${p.lhs} → ${rhsText(p.rhs)}`

// «S → aSb | ε», una línea por no terminal.
export function grammarLines(grammar: Grammar): string[] {
  return grammar.nonterminals.flatMap((nonterminal) => {
    const own = grammar.productions.filter((p) => p.lhs === nonterminal)
    // ε al final de la línea.
    const bodies = [...own.filter((p) => p.rhs.length > 0), ...own.filter((p) => p.rhs.length === 0)].map((p) => rhsText(p.rhs))
    return bodies.length === 0 ? [] : [`${nonterminal} → ${bodies.join(" | ")}`]
  })
}

function rebuild(grammar: Grammar, productions: Production[], start = grammar.start): Grammar {
  const result = buildGrammar(start, productions)
  // Se conserva el orden original de los no terminales que siguen vivos.
  const order = [start, ...grammar.nonterminals.filter((n) => n !== start && result.nonterminals.includes(n))]
  return { ...result, nonterminals: [...order, ...result.nonterminals.filter((n) => !order.includes(n))], terminals: grammar.terminals.filter((t) => result.terminals.includes(t)).concat(result.terminals.filter((t) => !grammar.terminals.includes(t))) }
}

const same = (a: Production, b: Production) => a.lhs === b.lhs && a.rhs.length === b.rhs.length && a.rhs.every((s, i) => s === b.rhs[i])
function unique(productions: Production[]): Production[] {
  const result: Production[] = []
  for (const p of productions) if (!result.some((q) => same(p, q))) result.push(p)
  return result
}

export type Stage = {
  title: string
  grammar: Grammar
  // Lo que se ha calculado en el paso (conjuntos, pares…), una frase cada uno.
  notes: string[]
}

const setText = (items: string[]) => (items.length === 0 ? "∅" : `{${items.join(", ")}}`)

// ——— Limpieza ———

// No terminales que generan alguna palabra de terminales, por rondas.
export function generatingSymbols(grammar: Grammar): { symbols: string[]; rounds: string[][] } {
  const generating = new Set<string>()
  const rounds: string[][] = []
  for (let changed = true; changed; ) {
    changed = false
    const round: string[] = []
    for (const p of grammar.productions) {
      if (!generating.has(p.lhs) && p.rhs.every((s) => !isNonterminal(grammar, s) || generating.has(s))) {
        generating.add(p.lhs)
        round.push(p.lhs)
        changed = true
      }
    }
    if (round.length > 0) rounds.push([...new Set(round)])
  }
  return { symbols: grammar.nonterminals.filter((n) => generating.has(n)), rounds }
}

export function removeNonGenerating(grammar: Grammar): Stage {
  const { symbols, rounds } = generatingSymbols(grammar)
  const dead = grammar.nonterminals.filter((n) => !symbols.includes(n))
  const productions = grammar.productions.filter((p) => symbols.includes(p.lhs) && p.rhs.every((s) => !isNonterminal(grammar, s) || symbols.includes(s)))
  const notes = [
    rounds.length === 0 ? "Ningún no terminal genera palabras." : `Generadores, por rondas: ${rounds.map((round, i) => `${i + 1}.ª ${setText(round)}`).join("; ")}.`,
    dead.length === 0 ? "Todos los no terminales son generadores." : `No generadores, que se eliminan con las producciones donde aparecen: ${setText(dead)}.`,
  ]
  const result = symbols.includes(grammar.start) ? rebuild(grammar, productions) : { start: grammar.start, nonterminals: [grammar.start], terminals: [], productions: [] }
  if (!symbols.includes(grammar.start)) notes.push(`El símbolo inicial ${grammar.start} no genera ninguna palabra: el lenguaje es vacío.`)
  return { title: "Quitar los símbolos no generadores", grammar: result, notes }
}

export function removeUnreachable(grammar: Grammar): Stage {
  const reached = [grammar.start]
  for (let i = 0; i < reached.length; i++) {
    for (const p of grammar.productions.filter((q) => q.lhs === reached[i])) {
      for (const s of p.rhs) if (isNonterminal(grammar, s) && !reached.includes(s)) reached.push(s)
    }
  }
  const terminalsReached = [...new Set(grammar.productions.filter((p) => reached.includes(p.lhs)).flatMap((p) => p.rhs.filter((s) => !isNonterminal(grammar, s))))]
  const lost = grammar.nonterminals.filter((n) => !reached.includes(n))
  const productions = grammar.productions.filter((p) => reached.includes(p.lhs))
  return {
    title: "Quitar los símbolos inaccesibles",
    grammar: rebuild(grammar, productions),
    notes: [
      `Accesibles desde ${grammar.start}: ${setText(reached)}${terminalsReached.length ? ` y terminales ${setText(terminalsReached)}` : ""}.`,
      lost.length === 0 ? "Todos los no terminales son accesibles." : `Inaccesibles, que se eliminan: ${setText(lost)}.`,
    ],
  }
}

// ——— Producciones ε ———

export function nullableSymbols(grammar: Grammar): string[] {
  const nullable = new Set<string>()
  for (let changed = true; changed; ) {
    changed = false
    for (const p of grammar.productions) {
      if (!nullable.has(p.lhs) && p.rhs.every((s) => nullable.has(s))) {
        nullable.add(p.lhs)
        changed = true
      }
    }
  }
  return grammar.nonterminals.filter((n) => nullable.has(n))
}

// Un símbolo que no se usa del abecedario de no terminales (S', X, Y…) para los nuevos.
export function freshName(used: Iterable<string>, preferred: string[] = []): string {
  const taken = new Set(used)
  for (const name of [...preferred, ..."XYZWVUTRQPNMLKJIHGFEDCBA"]) if (!taken.has(name)) return name
  let n = 1
  while (taken.has(`X${n}`)) n++
  return `X${n}`
}

export function removeEpsilon(grammar: Grammar): Stage {
  const nullable = nullableSymbols(grammar)
  const notes = [nullable.length === 0 ? "Ningún no terminal es anulable: no hay producciones ε que quitar." : `Anulables (derivan ε): ${setText(nullable)}.`]
  const produced: Production[] = []
  for (const p of grammar.productions) {
    // Todas las formas de quitar o dejar cada anulable del lado derecho.
    let variants: string[][] = [[]]
    for (const s of p.rhs) {
      variants = variants.flatMap((v) => (nullable.includes(s) ? [[...v, s], v] : [[...v, s]]))
      if (variants.length > 4096) break
    }
    for (const rhs of variants) if (rhs.length > 0) produced.push({ lhs: p.lhs, rhs })
  }
  let productions = unique(produced)
  let start = grammar.start
  if (nullable.includes(grammar.start)) {
    const onRight = productions.some((p) => p.rhs.includes(grammar.start))
    if (onRight) {
      const fresh = `${grammar.start}'`
      start = fresh
      productions = [{ lhs: fresh, rhs: [grammar.start] }, { lhs: fresh, rhs: [] }, ...productions]
      notes.push(`ε está en el lenguaje y ${grammar.start} aparece a la derecha: se añade un símbolo inicial nuevo ${fresh} → ${grammar.start} | ε.`)
    } else {
      productions = [{ lhs: grammar.start, rhs: [] }, ...productions]
      notes.push(`ε está en el lenguaje y ${grammar.start} no aparece a la derecha: se conserva ${grammar.start} → ε.`)
    }
  }
  return { title: "Quitar las producciones ε", grammar: rebuild(grammar, productions, start), notes }
}

// ——— Producciones unitarias ———

export function unitPairs(grammar: Grammar): [string, string][] {
  const pairs: [string, string][] = grammar.nonterminals.map((n) => [n, n])
  for (let i = 0; i < pairs.length; i++) {
    const [a, b] = pairs[i]
    for (const p of grammar.productions) {
      if (p.lhs === b && p.rhs.length === 1 && isNonterminal(grammar, p.rhs[0]) && !pairs.some(([x, y]) => x === a && y === p.rhs[0])) pairs.push([a, p.rhs[0]])
    }
  }
  return pairs
}

export function removeUnit(grammar: Grammar): Stage {
  const pairs = unitPairs(grammar).filter(([a, b]) => a !== b)
  const productions: Production[] = []
  const isUnit = (p: Production) => p.rhs.length === 1 && isNonterminal(grammar, p.rhs[0])
  for (const p of grammar.productions) if (!isUnit(p)) productions.push(p)
  for (const [a, b] of pairs) for (const p of grammar.productions) if (p.lhs === b && !isUnit(p)) productions.push({ lhs: a, rhs: p.rhs })
  return {
    title: "Quitar las producciones unitarias",
    grammar: rebuild(grammar, unique(productions)),
    notes: [
      pairs.length === 0 ? "No hay producciones unitarias (A → B)." : `Pares unitarios (A, B) con A ⇒* B: ${pairs.map(([a, b]) => `(${a}, ${b})`).join(", ")}.`,
      ...(pairs.length > 0 ? ["Cada par (A, B) añade a A las producciones no unitarias de B, y se quitan las unitarias."] : []),
    ],
  }
}

// ——— Forma normal de Chomsky ———

export function isChomsky(grammar: Grammar): boolean {
  return grammar.productions.every((p) => {
    if (p.rhs.length === 0) return p.lhs === grammar.start && !grammar.productions.some((q) => q.rhs.includes(grammar.start))
    if (p.rhs.length === 1) return !isNonterminal(grammar, p.rhs[0])
    return p.rhs.length === 2 && p.rhs.every((s) => isNonterminal(grammar, s))
  })
}

export function replaceTerminals(grammar: Grammar): Stage {
  const used = new Set([...grammar.nonterminals])
  const names = new Map<string, string>()
  const extra: Production[] = []
  const productions = grammar.productions.map((p) => {
    if (p.rhs.length < 2) return p
    return {
      lhs: p.lhs,
      rhs: p.rhs.map((s) => {
        if (isNonterminal(grammar, s)) return s
        if (!names.has(s)) {
          const name = freshName(used, [`C_${s}`])
          used.add(name)
          names.set(s, name)
          extra.push({ lhs: name, rhs: [s] })
        }
        return names.get(s) as string
      }),
    }
  })
  return {
    title: "Aislar los terminales en las producciones largas",
    grammar: rebuild(grammar, unique([...productions, ...extra])),
    notes: names.size === 0 ? ["Ninguna producción de longitud 2 o más contiene terminales."] : [`Cada terminal de una producción larga se sustituye por un no terminal nuevo: ${[...names].map(([t, n]) => `${n} → ${t}`).join(", ")}.`],
  }
}

export function binarize(grammar: Grammar): Stage {
  const used = new Set(grammar.nonterminals)
  const productions: Production[] = []
  const created: string[] = []
  // Un mismo final de lado derecho (X₂…Xₖ) siempre da el mismo no terminal nuevo.
  const names = new Map<string, string>()
  let counter = 0
  for (const p of grammar.productions) {
    let rhs = p.rhs
    let lhs = p.lhs
    while (rhs.length > 2) {
      const tail = rhs.slice(1)
      const id = tail.join("\u0000")
      let name = names.get(id)
      const isNew = name == null
      if (name == null) {
        do name = `D_${++counter}`
        while (used.has(name))
        used.add(name)
        names.set(id, name)
      }
      productions.push({ lhs, rhs: [rhs[0], name] })
      if (!isNew) {
        rhs = []
        lhs = ""
        break
      }
      created.push(`${name} → ${rhsText(tail)}`)
      lhs = name
      rhs = tail
    }
    if (lhs !== "") productions.push({ lhs, rhs })
  }
  return {
    title: "Partir las producciones de más de dos símbolos",
    grammar: rebuild(grammar, unique(productions)),
    notes: created.length === 0 ? ["Ninguna producción tiene más de dos símbolos."] : [`Una producción A → X₁X₂…Xₖ pasa a A → X₁D₁ con D₁ → X₂…Xₖ, y así hasta que quedan dos símbolos. Se crean: ${created.join("; ")}.`],
  }
}

export type ChomskyResult = { stages: Stage[]; grammar: Grammar; empty: boolean }

// De la gramática dada a la forma normal de Chomsky, con cada paso. El orden evita deshacer lo ya hecho: primero
// se quitan las producciones ε y las unitarias (que pueden dejar símbolos inútiles), después se limpia y por último se
// aíslan los terminales y se parten las producciones largas.
export function toChomsky(grammar: Grammar): ChomskyResult {
  const stages: Stage[] = []
  const run = (stage: Stage) => {
    stages.push(stage)
    return stage.grammar
  }
  let current = run(removeEpsilon(grammar))
  current = run(removeUnit(current))
  current = run(removeNonGenerating(current))
  if (current.productions.length === 0) return { stages, grammar: current, empty: true }
  current = run(removeUnreachable(current))
  current = run(replaceTerminals(current))
  current = run(binarize(current))
  return { stages, grammar: current, empty: false }
}

// Limpieza sola: no generadores y después inaccesibles (en ese orden: al revés no basta).
export function cleanGrammar(grammar: Grammar): Stage[] {
  const first = removeNonGenerating(grammar)
  return first.grammar.productions.length === 0 ? [first] : [first, removeUnreachable(first.grammar)]
}

// ——— CYK ———

export type CykTable = {
  word: string[]
  // cells[l - 1][i]: no terminales que derivan word[i .. i + l - 1].
  cells: string[][][]
  accepted: boolean
}

// CYK sobre una gramática en forma normal de Chomsky. La palabra vacía solo se acepta con S → ε.
export function cyk(grammar: Grammar, wordText: string): CykTable {
  const word = Array.from(wordText)
  const n = word.length
  const cells: string[][][] = Array.from({ length: n }, (_, l) => Array.from({ length: n - l }, () => [] as string[]))
  for (let i = 0; i < n; i++) {
    for (const p of grammar.productions) if (p.rhs.length === 1 && p.rhs[0] === word[i] && !cells[0][i].includes(p.lhs)) cells[0][i].push(p.lhs)
  }
  for (let length = 2; length <= n; length++) {
    for (let i = 0; i + length <= n; i++) {
      for (let split = 1; split < length; split++) {
        const left = cells[split - 1][i]
        const right = cells[length - split - 1][i + split]
        for (const p of grammar.productions) {
          if (p.rhs.length === 2 && left.includes(p.rhs[0]) && right.includes(p.rhs[1]) && !cells[length - 1][i].includes(p.lhs)) cells[length - 1][i].push(p.lhs)
        }
      }
    }
  }
  for (const level of cells) for (const cell of level) cell.sort((a, b) => grammar.nonterminals.indexOf(a) - grammar.nonterminals.indexOf(b))
  const accepted = n === 0 ? grammar.productions.some((p) => p.lhs === grammar.start && p.rhs.length === 0) : cells[n - 1][0].includes(grammar.start)
  return { word, cells, accepted }
}

// ——— Árbol de derivación y derivaciones ———

export type Tree = {
  symbol: string
  // null: terminal; []: un no terminal que deriva ε.
  children: Tree[] | null
  production: Production | null
}

// Un árbol de derivación de la palabra con la gramática tal cual (sin pasarla a FNC), o null si no pertenece.
// Para cada fragmento de la palabra y cada no terminal se guarda la primera producción que lo deriva: se usa solo
// lo ya derivado (también para los ciclos A ⇒ B ⇒ A del mismo fragmento), así que el árbol es finito.
export function parseTree(grammar: Grammar, wordText: string): Tree | null {
  const word = Array.from(wordText)
  const n = word.length
  type Witness = { production: Production; spans: [number, number][] }
  const derives = new Map<string, Witness>()
  const key = (a: string, i: number, j: number) => `${a}\u0000${i}\u0000${j}`

  // Reparte word[start..end) entre los símbolos del lado derecho a partir del índice k.
  const split = (rhs: string[], k: number, start: number, end: number): [number, number][] | null => {
    if (k === rhs.length) return start === end ? [] : null
    const symbol = rhs[k]
    if (!isNonterminal(grammar, symbol)) {
      if (start < end && word[start] === symbol) {
        const rest = split(rhs, k + 1, start + 1, end)
        return rest && [[start, start + 1], ...rest]
      }
      return null
    }
    for (let mid = start; mid <= end; mid++) {
      if (!derives.has(key(symbol, start, mid))) continue
      const rest = split(rhs, k + 1, mid, end)
      if (rest) return [[start, mid], ...rest]
    }
    return null
  }

  for (let length = 0; length <= n; length++) {
    for (let i = 0; i + length <= n; i++) {
      const j = i + length
      for (let changed = true; changed; ) {
        changed = false
        for (const p of grammar.productions) {
          if (derives.has(key(p.lhs, i, j))) continue
          const spans = split(p.rhs, 0, i, j)
          if (spans) {
            derives.set(key(p.lhs, i, j), { production: p, spans })
            changed = true
          }
        }
      }
    }
  }

  const build = (symbol: string, i: number, j: number): Tree => {
    const witness = derives.get(key(symbol, i, j)) as Witness
    const children = witness.production.rhs.map((child, index): Tree => {
      const [from, to] = witness.spans[index]
      return isNonterminal(grammar, child) ? build(child, from, to) : { symbol: child, children: null, production: null }
    })
    return { symbol, children, production: witness.production }
  }
  return derives.has(key(grammar.start, 0, n)) ? build(grammar.start, 0, n) : null
}

export type DerivationStep = { form: string[]; production: Production | null }

// Derivación por la izquierda o por la derecha que sigue el árbol: en cada paso se expande el no terminal que está
// más a la izquierda (o más a la derecha) de la forma sentencial.
export function derivation(tree: Tree, side: "left" | "right"): DerivationStep[] {
  let frontier: Tree[] = [tree]
  const steps: DerivationStep[] = [{ form: [tree.symbol], production: null }]
  for (;;) {
    const indices = frontier.flatMap((node, i) => (node.children ? [i] : []))
    if (indices.length === 0) return steps
    const at = side === "left" ? indices[0] : indices[indices.length - 1]
    const node = frontier[at]
    frontier = [...frontier.slice(0, at), ...(node.children as Tree[]), ...frontier.slice(at + 1)]
    steps.push({ form: frontier.map((t) => t.symbol), production: node.production })
  }
}

export const formText = (form: string[]) => (form.length === 0 ? "ε" : form.every((s) => Array.from(s).length === 1) ? form.join("") : form.join(" "))

// Los nodos y aristas del árbol, para dibujarlo (los no terminales que derivan ε llevan un hijo «ε»).
export function treeDiagram(tree: Tree): { nodes: { id: string; label: string }[]; edges: { from: string; to: string }[] } {
  const nodes: { id: string; label: string }[] = []
  const edges: { from: string; to: string }[] = []
  let counter = 0
  const visit = (node: Tree): string => {
    const id = `n${counter++}`
    nodes.push({ id, label: node.symbol })
    if (node.children) {
      if (node.children.length === 0) {
        const leaf = `n${counter++}`
        nodes.push({ id: leaf, label: "ε" })
        edges.push({ from: id, to: leaf })
      }
      for (const child of node.children) edges.push({ from: id, to: visit(child) })
    }
    return id
  }
  visit(tree)
  return { nodes, edges }
}

export const treeYield = (tree: Tree): string[] => (tree.children ? tree.children.flatMap(treeYield) : [tree.symbol])
