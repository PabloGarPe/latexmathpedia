// Los cuerpos de los códigos: 𝔽q con los elementos numerados de 0 a q − 1 y las operaciones de `Field`, para usar la
// aritmética de polinomios de `poly-ring.ts`.

import type { Field } from "../algebra/poly-ring.ts"
import { factorize, modN } from "../algebra/zn.ts"
import { elementText, galoisField, type GaloisField } from "../crypto/gf.ts"

export type CodeField = Field<number> & { q: number; p: number; gf: GaloisField }

const cache = new Map<string, CodeField>()

// `variable` es el nombre del generador al escribir los elementos; sin él se escriben como números de 0 a q − 1.
export function codeField(q: number, variable?: string): CodeField {
  const id = `${q}|${variable ?? ""}`
  const known = cache.get(id)
  if (known) return known
  const [{ p, e }] = factorize(q)
  const gf = galoisField(p, e)
  const text = (a: number) => (variable && a >= p ? `(${elementText(a, p, variable)})` : String(a))
  const field: CodeField = {
    q, p, gf,
    zero: 0,
    one: 1,
    add: gf.add,
    sub: gf.sub,
    mul: gf.mul,
    div: gf.div,
    neg: gf.neg,
    isZero: (a) => a === 0,
    equals: (a, b) => a === b,
    isNegative: () => false,
    abs: (a) => a,
    isOne: (a) => a === 1,
    tex: (a) => text(a),
    text,
    fromFraction: (f) => {
      const [n, d] = [Number(f.n % BigInt(p)), Number(f.d % BigInt(p))]
      return d ? gf.div(modN(n, p), modN(d, p)) : null
    },
  }
  cache.set(id, field)
  return field
}

export const FIELD_OPTIONS = [2, 3, 4, 5, 7, 8, 9].map((q) => ({ value: String(q), label: `𝔽${"₀₁₂₃₄₅₆₇₈₉"[q]}${[4, 8, 9].includes(q) ? " (elementos numerados)" : ""}` }))

// En 𝔽₄, 𝔽₈ y 𝔽₉ los elementos se escriben como números: esto dice cuál es cada uno.
export function fieldLegend(q: number): string | null {
  const { p } = codeField(q)
  if (p === q) return null
  return Array.from({ length: q - p }, (_, i) => `${i + p} = ${elementText(i + p, p, "ξ")}`).join(" · ")
}
