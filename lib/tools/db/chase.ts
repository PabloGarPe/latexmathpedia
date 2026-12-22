// Descomposición sin pérdida (Bases de Datos, normalización): test del tableau (chase). Fila i del tableau = esquema Rᵢ; la celda
// (i, j) lleva el símbolo distinguido aⱼ si el atributo j está en Rᵢ y bᵢⱼ si no. Para cada dependencia X → Y, las filas que coinciden
// en X igualan Y (el símbolo distinguido gana). La descomposición es sin pérdida si alguna fila termina toda distinguida.
import { parseSchema, type Fd } from "./normalization.ts"

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Tableau = { rows: string[][]; changed: boolean }
export type ChaseStep = { fd: Fd; description: string; tableau: string[][] }
export type ChaseResult = { lossless: boolean; initial: string[][]; steps: ChaseStep[]; final: string[][]; winner: number | null }

export function parseDecomposition(text: string, attrs: string[]): Parsed<number[]> {
  const index = new Map(attrs.map((a, i) => [a, i]))
  const parts = (text.includes("(") ? text.split(/\)\s*[,;]?\s*\(?|\n/) : text.split(/[\n;,]+/)).map((p) => p.replace(/[()]/g, "").trim()).filter(Boolean)
  const masks: number[] = []
  for (const part of parts) {
    const tokens = part.split(/[\s,]+/).filter(Boolean)
    const names = tokens.length === 1 && !index.has(tokens[0]) && tokens[0].split("").every((c) => index.has(c)) ? tokens[0].split("") : tokens
    let mask = 0
    for (const nm of names) {
      const at = index.get(nm)
      if (at === undefined) return { ok: false, error: `«${nm}» no es un atributo de la relación.` }
      mask |= 1 << at
    }
    if (mask === 0) return { ok: false, error: "Hay un esquema vacío." }
    masks.push(mask)
  }
  if (masks.length < 2) return { ok: false, error: "Escribe al menos dos esquemas, por ejemplo «AB, BC»." }
  const union = masks.reduce((a, b) => a | b, 0)
  if (union !== (1 << attrs.length) - 1) {
    const missing = attrs.filter((_, i) => !(union & (1 << i)))
    return { ok: false, error: `La unión de los esquemas debe ser toda la relación: faltan ${missing.join(", ")}.` }
  }
  return { ok: true, value: masks }
}

export function chase(n: number, fds: Fd[], schemas: number[], attrs: string[]): ChaseResult {
  const sym = (i: number, j: number, inSchema: boolean) => (inSchema ? `a${attrs[j]}` : `b${i + 1}${attrs[j]}`)
  let rows = schemas.map((mask, i) => Array.from({ length: n }, (_, j) => sym(i, j, !!(mask & (1 << j)))))
  const initial = rows.map((r) => [...r])
  const steps: ChaseStep[] = []
  const distinguished = (s: string) => s.startsWith("a")
  const rename = (from: string, to: string) => (rows = rows.map((r) => r.map((c) => (c === from ? to : c))))
  let changed = true
  let guard = 0
  while (changed && guard++ < 200) {
    changed = false
    for (const fd of fds) {
      const lhs = Array.from({ length: n }, (_, j) => j).filter((j) => fd.lhs & (1 << j))
      const rhs = Array.from({ length: n }, (_, j) => j).filter((j) => fd.rhs & (1 << j))
      for (let p = 0; p < rows.length; p++) {
        for (let q = p + 1; q < rows.length; q++) {
          if (!lhs.every((j) => rows[p][j] === rows[q][j])) continue
          for (const j of rhs) {
            const [x, y] = [rows[p][j], rows[q][j]]
            if (x === y) continue
            const keep = distinguished(x) ? x : distinguished(y) ? y : x < y ? x : y
            const drop = keep === x ? y : x
            rename(drop, keep)
            changed = true
            steps.push({ fd, description: `Las filas ${p + 1} y ${q + 1} coinciden en ${lhs.map((k) => attrs[k]).join("")}: se iguala ${drop} con ${keep} en la columna ${attrs[j]}.`, tableau: rows.map((r) => [...r]) })
          }
        }
      }
    }
  }
  const winner = rows.findIndex((r) => r.every(distinguished))
  return { lossless: winner >= 0, initial, steps, final: rows, winner: winner >= 0 ? winner : null }
}

export function chaseFromText(attrText: string, fdText: string, decompositionText: string): Parsed<{ attrs: string[]; fds: Fd[]; schemas: number[]; result: ChaseResult }> {
  const schema = parseSchema(attrText, fdText)
  if (!schema.ok) return schema
  const schemas = parseDecomposition(decompositionText, schema.value.attrs)
  if (!schemas.ok) return schemas
  return { ok: true, value: { attrs: schema.value.attrs, fds: schema.value.fds, schemas: schemas.value, result: chase(schema.value.attrs.length, schema.value.fds, schemas.value, schema.value.attrs) } }
}
