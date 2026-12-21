import { constant, evaluate, parseExpression, type Parsed } from "@/lib/tools/numeric/expression"
import { formatNumber, texNumber } from "@/lib/tools/format"
import type { F, Integral } from "@/lib/tools/analysis/quadrature"

// Piezas comunes de las herramientas de Análisis III: valores que pueden ser ∞, integrales con su estado y curvas
// con saltos.

const clean = (x: number) => (Math.abs(x) < 1e-12 ? 0 : x)
export const numberText = (x: number, digits = 6) => (x === Infinity ? "∞" : x === -Infinity ? "−∞" : formatNumber(clean(x), digits).replace("-", "−"))
export const numberTex = (x: number, digits = 6) => (x === Infinity ? "\\infty" : x === -Infinity ? "-\\infty" : texNumber(clean(x), digits))

export function integralText(integral: Integral, digits = 6): string {
  if (integral.status === "indefinida") return "no existe"
  if (integral.status === "dudosa") return "sin decidir"
  return numberText(integral.value, digits)
}
export function integralTex(integral: Integral, digits = 6): string {
  if (integral.status === "indefinida") return "\\text{no existe}"
  if (integral.status === "dudosa") return "\\text{sin decidir}"
  return numberTex(integral.value, digits)
}

// Texto largo dentro de una celda de `DataTable`.
export const Why = ({ children }: { children: React.ReactNode }) => <span className="block min-w-48 text-left whitespace-normal">{children}</span>

// Puntos para `PlotChart`: la curva se corta en cada salto en vez de unirlo con una raya.
export function curvePoints(f: F, from: number, to: number, breaks: number[] = [], samples = 400): { x: number; y: number }[] {
  const cuts = [from, ...breaks.filter((x) => x > from && x < to), to]
  const points: { x: number; y: number }[] = []
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1], cuts[i]]
    const count = Math.max(4, Math.round((samples * (b - a)) / (to - from)))
    const inset = (b - a) * 1e-7
    for (let k = 0; k <= count; k++) {
      const x = a + ((b - a) * k) / count
      points.push({ x, y: f(k === 0 ? a + inset : k === count ? b - inset : x) })
    }
    points.push({ x: b, y: NaN })
  }
  return points
}

// Un número escrito como expresión sin variables: «pi/2», «2*pi», «1/3»; «inf» si se admite.
export function readConstant(text: string, infinite = false): Parsed<number> {
  const match = /^([+\-−]?)\s*(?:∞|inf|infinito)$/i.exec(text.trim())
  if (match) return infinite ? { ok: true, value: match[1] === "-" || match[1] === "−" ? -Infinity : Infinity } : { ok: false, error: "Tiene que ser finito." }
  const node = parseExpression(text, [], "Escribe un número.")
  if (!node.ok) return node
  const value = evaluate(node.value, constant(0), constant(0)).v
  return Number.isFinite(value) ? { ok: true, value } : { ok: false, error: "No es un número real." }
}

// Un exponente p de ‖·‖_p: número positivo o «inf».
export function readExponent(text: string, min = 1): Parsed<number> {
  const p = readConstant(text, true)
  if (!p.ok) return p
  if (p.value < min || p.value <= 0) return { ok: false, error: min === 1 ? "p tiene que ser al menos 1." : `p tiene que ser al menos ${numberText(min)}.` }
  if (p.value > 100 && p.value !== Infinity) return { ok: false, error: "Como mucho 100, o «inf»." }
  return p
}
export const errorOf = (parsed: Parsed<unknown> | null) => (parsed && !parsed.ok ? parsed.error : null)

export const listText = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`)

// Subíndice de texto: S₇, s₁₀.
export const subscript = (n: number) => [...String(n)].map((digit) => "₀₁₂₃₄₅₆₇₈₉"[Number(digit)]).join("")
export const superscript = (n: number) => [...String(n)].map((digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(digit)]).join("")
