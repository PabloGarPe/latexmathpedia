// Claves y dependencias funcionales que cumple una instancia de relación (Bases de Datos, tema 2): superclaves, claves candidatas y
// dependencias X → A mínimas que no viola ninguna fila. Una instancia solo puede refutar una dependencia, nunca probarla: lo que sale
// es lo que los datos no contradicen.
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Table = { attrs: string[]; rows: string[][] }

export const MAX_COLUMNS = 10
export const MAX_ROWS = 500

export function parseTable(text: string): Parsed<Table> {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (lines.length < 2) return { ok: false, error: "Escribe la cabecera con los atributos y al menos una fila." }
  const delimiter = lines[0].includes("\t") ? "\t" : lines[0].includes(";") ? ";" : ","
  const split = (l: string) => l.split(delimiter).map((c) => c.trim())
  const attrs = split(lines[0])
  if (attrs.some((a) => !a)) return { ok: false, error: "Hay un atributo sin nombre en la cabecera." }
  if (new Set(attrs).size !== attrs.length) return { ok: false, error: "Hay atributos repetidos." }
  if (attrs.length > MAX_COLUMNS) return { ok: false, error: `Como mucho ${MAX_COLUMNS} columnas.` }
  if (lines.length - 1 > MAX_ROWS) return { ok: false, error: `Como mucho ${MAX_ROWS} filas.` }
  const rows: string[][] = []
  for (let i = 1; i < lines.length; i++) {
    const cells = split(lines[i])
    if (cells.length !== attrs.length) return { ok: false, error: `La fila ${i} tiene ${cells.length} valores y hay ${attrs.length} atributos.` }
    rows.push(cells)
  }
  return { ok: true, value: { attrs, rows } }
}

const popcount = (m: number) => {
  let c = 0
  for (; m; m &= m - 1) c++
  return c
}

const cols = (mask: number, n: number) => Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i))

// ¿Determinan las columnas de `lhs` las de `rhs` en todas las filas?
export function holds(table: Table, lhs: number, rhs: number): boolean {
  const n = table.attrs.length
  const l = cols(lhs, n)
  const r = cols(rhs, n)
  const seen = new Map<string, string>()
  for (const row of table.rows) {
    const key = l.map((i) => row[i]).join("\u0001")
    const value = r.map((i) => row[i]).join("\u0001")
    const old = seen.get(key)
    if (old === undefined) seen.set(key, value)
    else if (old !== value) return false
  }
  return true
}

export type Analysis = {
  duplicates: number
  superkeys: number[]
  candidateKeys: number[]
  // Dependencias X → A con X mínimo (ninguna parte propia de X determina ya A).
  fds: { lhs: number; rhs: number }[]
}

export function analyze(table: Table): Analysis {
  const n = table.attrs.length
  const full = (1 << n) - 1
  const distinct = new Set(table.rows.map((r) => r.join("\u0001")))
  const unique = (mask: number) => holds(table, mask, full)
  const superkeys: number[] = []
  for (let m = 1; m <= full; m++) if (unique(m)) superkeys.push(m)
  const candidateKeys = superkeys.filter((m) => !superkeys.some((s) => s !== m && (s & m) === s))
  const fds: Analysis["fds"] = []
  const maxLhs = Math.min(3, n - 1)
  for (let a = 0; a < n; a++) {
    const found: number[] = []
    for (let size = 1; size <= maxLhs; size++) {
      for (let m = 1; m <= full; m++) {
        if (popcount(m) !== size || m & (1 << a)) continue
        if (found.some((f) => (f & m) === f)) continue
        if (holds(table, m, 1 << a)) found.push(m)
      }
    }
    for (const f of found) fds.push({ lhs: f, rhs: 1 << a })
  }
  return { duplicates: table.rows.length - distinct.size, superkeys, candidateKeys, fds }
}

export const nameSet = (mask: number, attrs: string[]) => cols(mask, attrs.length).map((i) => attrs[i]).join(", ")
