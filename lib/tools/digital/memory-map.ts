// Mapa de memoria: dónde cae cada dispositivo en el espacio de direcciones y qué líneas del bus lo activan.

export const MAX_ADDRESS_BITS = 32
export const MAX_CHIPS = 24

export type ChipRequest = { name: string; size: number; base: number | null }

export type PlacedChip = {
  name: string
  size: number
  base: number
  end: number
  /** Líneas de dirección propias del chip (log₂ del tamaño). */
  lines: number
  /** Valor de las líneas de dirección altas que lo seleccionan (`a_{n-1}…a_k`), vacío si el chip ocupa todo el espacio. */
  select: string
  /** Función de activación: producto de las líneas altas, negadas donde valen 0. */
  activation: string
  auto: boolean
}

export type MapResult =
  | { ok: false; error: string }
  | {
      ok: true
      addressBits: number
      space: number
      chips: PlacedChip[]
      overlaps: { a: string; b: string; from: number; to: number }[]
      holes: { from: number; to: number }[]
    }

const isPowerOfTwo = (n: number) => n > 0 && Number.isInteger(n) && (n & (n - 1)) === 0 && n < 2 ** 31
const log2 = (n: number) => Math.round(Math.log2(n))

export function parseSize(token: string): number | null {
  const power = /^2\^(\d{1,2})$/.exec(token)
  if (power) return 2 ** Number(power[1])
  const m = /^(\d+)(ki|mi|gi)?$/i.exec(token)
  if (!m) return null
  const factor = m[2] ? { ki: 2 ** 10, mi: 2 ** 20, gi: 2 ** 30 }[m[2].toLowerCase() as "ki" | "mi" | "gi"] : 1
  return Number(m[1]) * factor
}

export const parseHexAddress = (token: string): number | null => {
  const clean = token.replace(/^0x/i, "").replace(/h$/i, "")
  return /^[0-9a-f]{1,8}$/i.test(clean) ? parseInt(clean, 16) : null
}

/** Una línea por dispositivo: `nombre tamaño [dirección inicial en hexadecimal]`, p. ej. `ROM 4Ki F000`. */
export function parseChips(text: string): { ok: true; chips: ChipRequest[] } | { ok: false; error: string } {
  const lines = text.split(/\n/).map((line) => line.trim()).filter(Boolean)
  if (lines.length === 0) return { ok: false, error: "Escribe al menos un dispositivo." }
  if (lines.length > MAX_CHIPS) return { ok: false, error: `Como mucho ${MAX_CHIPS} dispositivos.` }
  const chips: ChipRequest[] = []
  for (const line of lines) {
    const tokens = line.split(/[\s,;]+/).filter(Boolean)
    if (tokens.length < 2 || tokens.length > 3) return { ok: false, error: `«${line}»: usa «nombre tamaño [dirección]».` }
    const size = parseSize(tokens[1])
    if (size == null) return { ok: false, error: `«${line}»: el tamaño debe ser un número (4, 1Ki, 1Mi o 2^10).` }
    const base = tokens[2] === undefined ? null : parseHexAddress(tokens[2])
    if (tokens[2] !== undefined && base == null) return { ok: false, error: `«${line}»: la dirección inicial debe estar en hexadecimal.` }
    chips.push({ name: tokens[0], size, base })
  }
  return { ok: true, chips }
}

const literal = (index: number, value: string) => (value === "1" ? `a${index}` : `¬a${index}`)

export function buildMap(addressBits: number, requests: ChipRequest[]): MapResult {
  if (!Number.isInteger(addressBits) || addressBits < 1 || addressBits > MAX_ADDRESS_BITS) return { ok: false, error: `Entre 1 y ${MAX_ADDRESS_BITS} líneas de dirección.` }
  const space = 2 ** addressBits
  for (const chip of requests) {
    if (!isPowerOfTwo(chip.size)) return { ok: false, error: `«${chip.name}»: un chip tiene 2ᵏ palabras y ${chip.size} no es potencia de 2.` }
    if (chip.size > space) return { ok: false, error: `«${chip.name}»: ${chip.size} palabras no caben en un espacio de ${space}.` }
    if (chip.base != null) {
      if (chip.base % chip.size !== 0) return { ok: false, error: `«${chip.name}»: empieza en ${chip.base.toString(16).toUpperCase()}ₕ, que no es múltiplo de su tamaño; las líneas bajas del chip quedarían mezcladas con las de selección.` }
      if (chip.base + chip.size > space) return { ok: false, error: `«${chip.name}»: se sale del espacio de direcciones.` }
    }
  }
  // Primero se colocan los que traen dirección y luego los demás, en orden, en el primer hueco alineado.
  const occupied: { from: number; to: number }[] = requests.filter((c) => c.base != null).map((c) => ({ from: c.base as number, to: (c.base as number) + c.size - 1 }))
  const placed: PlacedChip[] = []
  const bases = new Map<ChipRequest, number>()
  for (const chip of requests) {
    if (chip.base != null) {
      bases.set(chip, chip.base)
      continue
    }
    let candidate = 0
    let found = false
    while (candidate + chip.size <= space) {
      const to = candidate + chip.size - 1
      if (!occupied.some((o) => candidate <= o.to && to >= o.from)) {
        found = true
        break
      }
      candidate += chip.size
    }
    if (!found) return { ok: false, error: `«${chip.name}»: no queda un hueco alineado para ${chip.size} palabras.` }
    occupied.push({ from: candidate, to: candidate + chip.size - 1 })
    bases.set(chip, candidate)
  }
  for (const chip of requests) {
    const base = bases.get(chip) as number
    const lines = log2(chip.size)
    const upper = addressBits - lines
    const select = upper === 0 ? "" : Math.floor(base / chip.size).toString(2).padStart(upper, "0")
    const activation = upper === 0 ? "1" : select.split("").map((value, i) => literal(addressBits - 1 - i, value)).join(" · ")
    placed.push({ name: chip.name, size: chip.size, base, end: base + chip.size - 1, lines, select, activation, auto: chip.base == null })
  }
  const overlaps: { a: string; b: string; from: number; to: number }[] = []
  for (let i = 0; i < placed.length; i++)
    for (let j = i + 1; j < placed.length; j++) {
      const from = Math.max(placed[i].base, placed[j].base)
      const to = Math.min(placed[i].end, placed[j].end)
      if (from <= to) overlaps.push({ a: placed[i].name, b: placed[j].name, from, to })
    }
  const sorted = [...placed].sort((x, y) => x.base - y.base)
  const holes: { from: number; to: number }[] = []
  let cursor = 0
  for (const chip of sorted) {
    if (chip.base > cursor) holes.push({ from: cursor, to: chip.base - 1 })
    cursor = Math.max(cursor, chip.end + 1)
  }
  if (cursor < space) holes.push({ from: cursor, to: space - 1 })
  return { ok: true, addressBits, space, chips: placed, overlaps, holes }
}

/** Dispositivos que responden a una dirección (más de uno es un conflicto de bus) con el desplazamiento dentro de cada uno. */
export const locate = (chips: PlacedChip[], address: number) => chips.filter((c) => address >= c.base && address <= c.end).map((c) => ({ chip: c, offset: address - c.base }))

export const hexAddress = (value: number, addressBits: number) => value.toString(16).toUpperCase().padStart(Math.ceil(addressBits / 4), "0")
