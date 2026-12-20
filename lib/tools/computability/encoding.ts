// Funciones de pareja (Cantor y 2ˣ(2y+1)−1) y codificación de programas While básicos como números
// naturales: una biyección entre ℕ y los programas, así que todo número es un programa y viceversa.
// Todo con `BigInt`: los códigos crecen muy deprisa. Puro y sin framework.
import { canonicalName, type Parsed, type Program, type Stmt } from "./while.ts"

// (El `target` es ES2017: nada de literales `0n`; ver también `algebra/fraction.ts`.)
const B0 = BigInt(0)
const B1 = BigInt(1)
const B2 = BigInt(2)
const B3 = BigInt(3)
const B4 = BigInt(4)
const B8 = BigInt(8)

export type PairKind = "cantor" | "cutland"

export const PAIR_KINDS: { value: PairKind; label: string }[] = [
  { value: "cantor", label: "Cantor: ⟨x, y⟩ = (x + y)(x + y + 1)/2 + y" },
  { value: "cutland", label: "Potencias de 2: ⟨x, y⟩ = 2ˣ(2y + 1) − 1" },
]

// Raíz cuadrada entera (Newton sobre BigInt).
export function isqrt(n: bigint): bigint {
  if (n < B2) return n
  // Newton desde una cota superior: la sucesión baja hasta la raíz entera.
  let x = B1 << BigInt((n.toString(2).length + 1) >> 1)
  for (;;) {
    const y = (x + n / x) >> B1
    if (y >= x) return x
    x = y
  }
}

export function pair(kind: PairKind, x: bigint, y: bigint): bigint {
  if (kind === "cantor") return ((x + y) * (x + y + B1)) / B2 + y
  return (B1 << x) * (B2 * y + B1) - B1
}

export function unpair(kind: PairKind, z: bigint): [bigint, bigint] {
  if (kind === "cantor") {
    const w = (isqrt(B8 * z + B1) - B1) / B2
    const y = z - (w * (w + B1)) / B2
    return [w - y, y]
  }
  let n = z + B1
  let x = B0
  while ((n & B1) === B0) {
    n >>= B1
    x++
  }
  return [x, (n - B1) / B2]
}

export const MAX_DIGITS = 600

// Índice de variable: `Y` es X0 y `X<n>` es Xn (cualquier otro nombre no tiene código).
export function variableIndex(name: string): number | null {
  const canonical = canonicalName(name)
  if (canonical === "Y") return 0
  const match = /^X(\d+)$/.exec(canonical)
  if (!match) return null
  const n = Number(match[1])
  return Number.isSafeInteger(n) && n <= 1000 ? n : null
}

export type CodedInstruction = { text: string; code: bigint; depth: number }

// Código de un programa básico: 0 el vacío y 1 + ⟨c(I₁), c(resto)⟩ el de I₁ seguida del resto.
// Instrucción: 4i (Xi := 0), 4i + 1 (Xi := Xi + 1), 4i + 2 (Xi := Xi − 1) y 4⟨i, c(P)⟩ + 3 (while Xi ≠ 0 do P od).
// `listing` recoge el código de cada instrucción (de fuera adentro) para enseñar el cálculo.
export function encodeProgram(program: Program, kind: PairKind): Parsed<{ code: bigint; listing: CodedInstruction[] }> {
  const listing: CodedInstruction[] = []
  let error: string | null = null
  const fail = (message: string): bigint => {
    error ??= message
    return B0
  }
  const encodeList = (body: Stmt[], depth: number): bigint => {
    let rest = B0
    // De la última instrucción a la primera: el código se construye desde el final.
    const codes: bigint[] = []
    for (const stmt of body) codes.push(encodeStmt(stmt, depth))
    for (let k = codes.length - 1; k >= 0; k--) rest = B1 + pair(kind, codes[k], rest)
    return rest
  }
  const encodeStmt = (stmt: Stmt, depth: number): bigint => {
    if (stmt.t === "if") return fail(`Línea ${stmt.line}: el «if» no es un comando básico. Sustitúyelo por un while o pásalo a la herramienta del intérprete.`)
    if (stmt.t === "while") {
      const { cond } = stmt
      if (!(cond.op === "ne" && cond.a.k === "var" && cond.b.k === "num" && cond.b.n === 0)) return fail(`Línea ${stmt.line}: la condición del while tiene que ser «Xi ≠ 0».`)
      const i = variableIndex(cond.a.name)
      if (i == null) return fail(`Línea ${stmt.line}: «${cond.a.name}» no es una variable X0, X1, X2… (Y es X0).`)
      const slot = listing.length
      listing.push({ text: `while ${cond.a.name} ≠ 0 do … od`, code: B0, depth })
      const inner = encodeList(stmt.body, depth + 1)
      const code = B4 * pair(kind, BigInt(i), inner) + B3
      listing[slot].code = code
      return code
    }
    const { target, expr } = stmt
    const i = variableIndex(target)
    if (i == null) return fail(`Línea ${stmt.line}: «${target}» no es una variable X0, X1, X2… (Y es X0).`)
    let tag = -1
    if (expr.k === "atom" && expr.a.k === "num" && expr.a.n === 0) tag = 0
    else if ((expr.k === "add" || expr.k === "sub") && expr.a.k === "var" && expr.a.name === target && expr.b.k === "num" && expr.b.n === 1) tag = expr.k === "add" ? 1 : 2
    if (tag < 0) return fail(`Línea ${stmt.line}: solo hay cuatro comandos básicos: Xi := 0, Xi := Xi + 1, Xi := Xi − 1 y while Xi ≠ 0 do … od.`)
    const code = B4 * BigInt(i) + BigInt(tag)
    listing.push({ text: tag === 0 ? `X${i} := 0` : tag === 1 ? `X${i} := X${i} + 1` : `X${i} := X${i} − 1`, code, depth })
    return code
  }
  const code = encodeList(program.body, 0)
  if (error) return { ok: false, error }
  if (code.toString().length > MAX_DIGITS) return { ok: false, error: `El código tiene más de ${MAX_DIGITS} cifras: el programa es demasiado grande para enseñarlo.` }
  return { ok: true, value: { code, listing } }
}

export const MAX_DECODED_COMMANDS = 400

// Programa de un número, en texto (con sangría). `null` si el programa tendría más de `MAX_DECODED_COMMANDS` comandos.
export function decodeProgram(code: bigint, kind: PairKind): { text: string; commands: number } | null {
  const lines: string[] = []
  let count = 0
  let overflow = false
  const decodeList = (z: bigint, level: number) => {
    let current = z
    while (current > B0 && !overflow) {
      const [head, rest] = unpair(kind, current - B1)
      const tag = Number(head % B4)
      const payload = head / B4
      const pad = "  ".repeat(level)
      if (++count > MAX_DECODED_COMMANDS) {
        overflow = true
        return
      }
      if (tag === 0) lines.push(`${pad}X${payload} := 0`)
      else if (tag === 1) lines.push(`${pad}X${payload} := X${payload} + 1`)
      else if (tag === 2) lines.push(`${pad}X${payload} := X${payload} − 1`)
      else {
        const [i, inner] = unpair(kind, payload)
        lines.push(`${pad}while X${i} ≠ 0 do`)
        decodeList(inner, level + 1)
        lines.push(`${pad}od`)
      }
      current = rest
    }
  }
  decodeList(code, 0)
  return overflow ? null : { text: lines.join("\n"), commands: count }
}

// Cadena con separador de miles; los números de más de `max` cifras se abrevian.
export function formatBig(n: bigint, max = 40): string {
  const digits = n.toString()
  if (digits.length > max) return `${digits.slice(0, 12)}…${digits.slice(-6)} (${digits.length} cifras)`
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, " ")
}
