// Planificación del brazo del disco: FCFS, SSTF, SCAN, C-SCAN, LOOK y C-LOOK.

export type DiskAlgorithm = "fcfs" | "sstf" | "scan" | "cscan" | "look" | "clook"
export const DISK_ALGORITHMS: { value: DiskAlgorithm; label: string }[] = [
  { value: "fcfs", label: "FCFS (en orden de llegada)" },
  { value: "sstf", label: "SSTF (la más cercana)" },
  { value: "scan", label: "SCAN (ascensor, hasta el extremo)" },
  { value: "cscan", label: "C-SCAN (circular, hasta el extremo)" },
  { value: "look", label: "LOOK (ascensor, hasta la última petición)" },
  { value: "clook", label: "C-LOOK (circular, hasta la última petición)" },
]
export type Direction = "up" | "down"

export type DiskRun = {
  // Posiciones por las que pasa el brazo, empezando en la inicial. Un tramo marcado `jump` es el retorno
  // de las variantes circulares.
  path: { cylinder: number; jump: boolean; serves: boolean }[]
  movement: number
  // Movimiento sin contar el retorno (solo difiere en C-SCAN y C-LOOK).
  movementWithoutReturn: number
  // Orden en que se atienden las peticiones.
  order: number[]
}
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_CYLINDERS = 1_000_000
export const MAX_REQUESTS = 60

export function parseRequests(text: string, cylinders: number): Parsed<number[]> {
  const tokens = text.split(/[\s,;]+/).filter(Boolean)
  if (tokens.length === 0) return { ok: false, error: "Escribe al menos una petición." }
  if (tokens.length > MAX_REQUESTS) return { ok: false, error: `Como mucho ${MAX_REQUESTS} peticiones.` }
  const values: number[] = []
  for (const token of tokens) {
    if (!/^\d{1,7}$/.test(token)) return { ok: false, error: `«${token.slice(0, 12)}» no es un cilindro (enteros no negativos).` }
    const value = Number(token)
    if (value >= cylinders) return { ok: false, error: `El cilindro ${value} no existe: van del 0 al ${cylinders - 1}.` }
    values.push(value)
  }
  return { ok: true, value: values }
}

// Los cilindros repetidos se atienden de una vez en SCAN/LOOK y variantes (el brazo pasa una sola vez); en
// FCFS y SSTF cada petición cuenta aparte (la repetida cuesta 0). `end` es el último cilindro del disco.
export function scheduleDisk(requests: number[], head: number, direction: Direction, algorithm: DiskAlgorithm, cylinders: number): DiskRun {
  const end = cylinders - 1
  const path: DiskRun["path"] = [{ cylinder: head, jump: false, serves: false }]
  const order: number[] = []
  const visit = (cylinder: number, serves: boolean, jump = false) => path.push({ cylinder, jump, serves })

  if (algorithm === "fcfs") {
    for (const r of requests) {
      visit(r, true)
      order.push(r)
    }
  } else if (algorithm === "sstf") {
    const pending = [...requests]
    let at = head
    while (pending.length) {
      let best = 0
      for (let i = 1; i < pending.length; i++) if (Math.abs(pending[i] - at) < Math.abs(pending[best] - at)) best = i
      at = pending.splice(best, 1)[0]
      visit(at, true)
      order.push(at)
    }
  } else {
    // Peticiones por delante del brazo (en el orden en que las encuentra) y por detrás.
    const sorted = [...new Set(requests)].sort((a, b) => a - b)
    const up = direction === "up"
    const ahead = up ? sorted.filter((r) => r >= head) : sorted.filter((r) => r <= head).reverse()
    const behind = up ? sorted.filter((r) => r < head) : sorted.filter((r) => r > head)
    const serve = (cylinder: number, jump = false) => {
      visit(cylinder, true, jump)
      order.push(cylinder)
    }
    const edge = up ? end : 0
    const opposite = up ? 0 : end
    ahead.forEach((r) => serve(r))
    if (behind.length > 0) {
      if (algorithm === "scan" || algorithm === "look") {
        if (algorithm === "scan") visit(edge, false)
        // Da la vuelta: las de detrás, en sentido contrario.
        ;(up ? [...behind].reverse() : behind).forEach((r) => serve(r))
      } else if (algorithm === "cscan") {
        visit(edge, false)
        visit(opposite, false, true)
        // Desde el extremo opuesto, en el mismo sentido de antes.
        ;(up ? behind : [...behind].reverse()).forEach((r) => serve(r))
      } else {
        // C-LOOK: salta a la petición más extrema de detrás y sigue en el mismo sentido.
        const sequence = up ? behind : [...behind].reverse()
        sequence.forEach((r, i) => serve(r, i === 0))
      }
    }
  }

  let movement = 0
  let withoutReturn = 0
  for (let i = 1; i < path.length; i++) {
    const distance = Math.abs(path[i].cylinder - path[i - 1].cylinder)
    movement += distance
    if (!path[i].jump) withoutReturn += distance
  }
  return { path, movement, movementWithoutReturn: withoutReturn, order }
}
