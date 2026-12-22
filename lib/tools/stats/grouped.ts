// Estadística descriptiva con datos agrupados en intervalos (apuntes de Estadística, tema 1): tabla de frecuencias,
// marcas de clase y las medidas calculadas con ellas (media, varianza, mediana, moda y cuantiles por interpolación).

export type ClassInterval = { lower: number; upper: number; count: number }

export type FrequencyRow = {
  lower: number
  upper: number
  mark: number
  width: number
  count: number
  relative: number
  cumulative: number
  cumulativeRelative: number
  // Altura del histograma: frecuencia entre la amplitud (necesaria si los intervalos no miden lo mismo).
  density: number
}

export type GroupedReport = {
  n: number
  rows: FrequencyRow[]
  mean: number
  variance: number
  sd: number
  sampleVariance: number | null
  modalClasses: number[]
  mode: number
  median: number
  coefficientOfVariation: number | null
  equalWidths: boolean
}

export function parseClasses(text: string, parse: (cell: string) => number | null): { ok: true; value: ClassInterval[] } | { ok: false; error: string } {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean)
  if (lines.length < 2) return { ok: false, error: "Hacen falta al menos dos intervalos." }
  if (lines.length > 60) return { ok: false, error: "Como máximo 60 intervalos." }
  const out: ClassInterval[] = []
  for (const [i, line] of lines.entries()) {
    const cells = line.split(/[\s;]+/).filter(Boolean)
    if (cells.length !== 3) return { ok: false, error: `La línea ${i + 1} tiene que ser: límite inferior, límite superior y frecuencia.` }
    const [lower, upper, count] = cells.map(parse)
    if (lower == null || upper == null || count == null) return { ok: false, error: `La línea ${i + 1} tiene algo que no es un número.` }
    if (upper <= lower) return { ok: false, error: `En la línea ${i + 1} el límite superior tiene que ser mayor que el inferior.` }
    if (count < 0 || !Number.isInteger(count)) return { ok: false, error: `La frecuencia de la línea ${i + 1} es un entero ≥ 0.` }
    if (out.length > 0 && lower < out[out.length - 1].upper - 1e-12) return { ok: false, error: `Los intervalos tienen que estar ordenados y sin solaparse (línea ${i + 1}).` }
    out.push({ lower, upper, count })
  }
  if (out.reduce((s, c) => s + c.count, 0) === 0) return { ok: false, error: "La frecuencia total es 0." }
  return { ok: true, value: out }
}

export function grouped(classes: ClassInterval[]): GroupedReport {
  const n = classes.reduce((s, c) => s + c.count, 0)
  let running = 0
  const rows: FrequencyRow[] = classes.map((c) => {
    running += c.count
    const width = c.upper - c.lower
    return { lower: c.lower, upper: c.upper, mark: (c.lower + c.upper) / 2, width, count: c.count, relative: c.count / n, cumulative: running, cumulativeRelative: running / n, density: c.count / width }
  })
  const mean = rows.reduce((s, r) => s + r.count * r.mark, 0) / n
  const variance = rows.reduce((s, r) => s + r.count * (r.mark - mean) ** 2, 0) / n
  const maxDensity = Math.max(...rows.map((r) => r.density))
  const modalClasses = rows.map((r, i) => (Math.abs(r.density - maxDensity) < 1e-12 ? i : -1)).filter((i) => i >= 0)
  const m = modalClasses[0]
  const prev = m > 0 ? rows[m - 1].density : 0
  const next = m < rows.length - 1 ? rows[m + 1].density : 0
  const d1 = rows[m].density - prev
  const d2 = rows[m].density - next
  return {
    n,
    rows,
    mean,
    variance,
    sd: Math.sqrt(variance),
    sampleVariance: n > 1 ? (variance * n) / (n - 1) : null,
    modalClasses,
    // Moda por interpolación: L + d₁/(d₁ + d₂) · amplitud (con las densidades, que sirve también con amplitudes distintas).
    mode: rows[m].lower + (d1 + d2 === 0 ? 0.5 : d1 / (d1 + d2)) * rows[m].width,
    median: quantile(rows, 0.5),
    coefficientOfVariation: mean !== 0 ? Math.sqrt(variance) / Math.abs(mean) : null,
    equalWidths: rows.every((r) => Math.abs(r.width - rows[0].width) < 1e-12),
  }
}

// Cuantil de orden p: se localiza el intervalo donde la frecuencia acumulada alcanza p·n y se interpola dentro de él.
export function quantile(rows: FrequencyRow[], p: number): number {
  const n = rows[rows.length - 1].cumulative
  const target = p * n
  let before = 0
  for (const r of rows) {
    if (r.cumulative >= target - 1e-12 && r.count > 0) return r.lower + ((target - before) / r.count) * r.width
    before = r.cumulative
  }
  return rows[rows.length - 1].upper
}
