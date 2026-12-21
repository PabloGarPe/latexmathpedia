import { evaluate, constant, parseExpression, tex, type Node, type Parsed } from "../numeric/expression.ts"

// Funciones a trozos escritas por el usuario, una línea por tramo: «de 0 a pi: x». Los extremos son expresiones
// (`pi/2`, `2*pi`, `inf`) y, en las sucesiones de funciones, pueden depender de n: «de 1/n a 2/n: n». Fuera de los
// tramos la función vale 0, así que «de 0 a 1: 1» es la función característica de [0, 1).

export type Bound = { infinite: 1 | -1 } | { node: Node }
export type Piece = { from: Bound; to: Bound; node: Node }
export type { Parsed }

const INFINITE = /^([+\-−]?)\s*(?:∞|inf|infinito|oo)$/i
const LINE = /^(?:de\s+)?(.+?)\s+a\s+(.+?)\s*:\s*(.+)$/i
const MAX_PIECES = 12

function parseBound(text: string, parameter: string | null): Parsed<Bound> {
  const infinite = INFINITE.exec(text.trim())
  if (infinite) return { ok: true, value: { infinite: infinite[1] === "-" || infinite[1] === "−" ? -1 : 1 } }
  const node = parseExpression(text, parameter ? [parameter] : [], "Falta un extremo.")
  return node.ok ? { ok: true, value: { node: node.value } } : node
}

export const boundValue = (bound: Bound, parameter = 0) => ("infinite" in bound ? bound.infinite * Infinity : evaluate(bound.node, constant(0), constant(parameter)).v)
export const boundTex = (bound: Bound) => ("infinite" in bound ? (bound.infinite > 0 ? "\\infty" : "-\\infty") : tex(bound.node))
export const pieceValue = (piece: Piece, x: number, parameter = 0) => evaluate(piece.node, constant(x), constant(parameter)).v

// `parameter`: nombre de la variable extra (n), o `null` si no la hay. `test`: valores con los que comprobar el orden.
export function parsePieces(text: string, parameter: string | null = null, test: number[] = [0]): Parsed<Piece[]> {
  const lines = text.split(/\n/).map((line) => line.trim()).filter(Boolean)
  if (lines.length === 0) return { ok: false, error: "Escribe al menos un tramo, como «de 0 a pi: x»." }
  if (lines.length > MAX_PIECES) return { ok: false, error: `Como mucho ${MAX_PIECES} tramos.` }
  const pieces: Piece[] = []
  for (const line of lines) {
    const match = LINE.exec(line)
    if (!match) return { ok: false, error: `No entiendo «${line.slice(0, 30)}». Escribe cada tramo como «de 0 a pi: x».` }
    const from = parseBound(match[1], parameter)
    if (!from.ok) return from
    const to = parseBound(match[2], parameter)
    if (!to.ok) return to
    const node = parseExpression(match[3], parameter ? ["x", parameter] : ["x"], "Falta la expresión del tramo.")
    if (!node.ok) return node
    pieces.push({ from: from.value, to: to.value, node: node.value })
  }
  for (const value of test) {
    const at = parameter ? ` con ${parameter} = ${value}` : ""
    for (const [i, piece] of pieces.entries()) {
      const [from, to] = [boundValue(piece.from, value), boundValue(piece.to, value)]
      if (Number.isNaN(from) || Number.isNaN(to)) return { ok: false, error: `Un extremo del tramo ${i + 1} no está definido${at}.` }
      if (from > to || (from === to && !parameter)) return { ok: false, error: `En el tramo ${i + 1} el primer extremo no es menor que el segundo${at}.` }
      if (i > 0 && from < boundValue(pieces[i - 1].to, value) - 1e-12) return { ok: false, error: `El tramo ${i + 1} empieza antes de que acabe el anterior${at}. Ponlos en orden.` }
    }
  }
  return { ok: true, value: pieces }
}

// La función: cada tramo es [desde, hasta), y el último incluye su extremo derecho.
export function piecewise(pieces: Piece[], parameter = 0): (x: number) => number {
  const bounds = pieces.map((piece) => [boundValue(piece.from, parameter), boundValue(piece.to, parameter)])
  return (x) => {
    for (let i = 0; i < pieces.length; i++) {
      const [from, to] = bounds[i]
      if (x >= from && (x < to || (x === to && i === pieces.length - 1))) return pieceValue(pieces[i], x, parameter)
    }
    return 0
  }
}
export const pieceBreaks = (pieces: Piece[], parameter = 0) =>
  [...new Set(pieces.flatMap((piece) => [boundValue(piece.from, parameter), boundValue(piece.to, parameter)]))].filter(Number.isFinite).sort((a, b) => a - b)

export function piecesTex(pieces: Piece[], variable = "x"): string {
  if (pieces.length === 1) return `${tex(pieces[0].node)}\\quad\\text{si }${rangeTex(pieces[0], variable)}`
  return `\\begin{cases}${pieces.map((piece) => `${tex(piece.node)} & \\text{si }${rangeTex(piece, variable)}`).join("\\\\")}\\end{cases}`
}
const rangeTex = (piece: Piece, variable: string) => {
  const low = "infinite" in piece.from ? "" : `${boundTex(piece.from)}\\le `
  const high = "infinite" in piece.to ? "" : `<${boundTex(piece.to)}`
  return low === "" && high === "" ? `${variable}\\in\\mathbb{R}` : `${low}${variable}${high}`
}
