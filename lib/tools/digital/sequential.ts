// Circuitos secuenciales: biestables síncronos (flanco ascendente) y registros con buffer triestado sobre un bus.

export type FlipFlopKind = "D" | "SR" | "JK" | "T"
export type Level = 0 | 1
export type State = 0 | 1 | "X"

export const FLIP_FLOPS: Record<FlipFlopKind, { label: string; inputs: string[]; equation: string }> = {
  D: { label: "Biestable D", inputs: ["D"], equation: "Q^{+}=D" },
  T: { label: "Biestable T", inputs: ["T"], equation: "Q^{+}=T\\oplus Q" },
  SR: { label: "Biestable SR", inputs: ["S", "R"], equation: "Q^{+}=S+\\bar R\\,Q\\quad(S\\cdot R=0)" },
  JK: { label: "Biestable JK", inputs: ["J", "K"], equation: "Q^{+}=J\\,\\bar Q+\\bar K\\,Q" },
}

export const MAX_CYCLES = 32

export function parseSequence(text: string, cycles?: number): { ok: true; values: Level[] } | { ok: false; error: string } {
  const clean = text.replace(/[\s,;]/g, "")
  if (clean === "") return { ok: false, error: "Escribe ceros y unos." }
  if (!/^[01]+$/.test(clean)) return { ok: false, error: "Solo ceros y unos." }
  if (clean.length > MAX_CYCLES) return { ok: false, error: `Como mucho ${MAX_CYCLES} ciclos.` }
  if (cycles !== undefined && clean.length !== cycles) return { ok: false, error: `Debe tener ${cycles} valores, como las demás señales.` }
  return { ok: true, values: clean.split("").map(Number) as Level[] }
}

export type FlipFlopStep = { cycle: number; inputs: Level[]; before: State; after: State; note: string }

function next(kind: FlipFlopKind, q: State, inputs: Level[]): { q: State; note: string } {
  if (kind === "D") return { q: inputs[0], note: inputs[0] ? "Q se pone a 1" : "Q se pone a 0" }
  if (kind === "T") {
    if (!inputs[0]) return { q, note: "T = 0: se mantiene" }
    return { q: q === "X" ? "X" : ((q ^ 1) as Level), note: "T = 1: se invierte" }
  }
  const [a, b] = inputs
  if (kind === "SR") {
    if (a && b) return { q: "X", note: "S = R = 1: combinación no permitida, la salida queda indeterminada" }
    if (a) return { q: 1, note: "S = 1: se pone a 1" }
    if (b) return { q: 0, note: "R = 1: se pone a 0" }
    return { q, note: "S = R = 0: se mantiene" }
  }
  if (a && b) return { q: q === "X" ? "X" : ((q ^ 1) as Level), note: "J = K = 1: se invierte" }
  if (a) return { q: 1, note: "J = 1, K = 0: se pone a 1" }
  if (b) return { q: 0, note: "J = 0, K = 1: se pone a 0" }
  return { q, note: "J = K = 0: se mantiene" }
}

/** `inputs[i]` es el valor de cada entrada en el flanco ascendente número `i`. */
export function simulateFlipFlop(kind: FlipFlopKind, initial: Level, inputs: Level[][]): FlipFlopStep[] {
  const steps: FlipFlopStep[] = []
  let q: State = initial
  const cycles = inputs[0]?.length ?? 0
  for (let i = 0; i < cycles; i++) {
    const values = inputs.map((signal) => signal[i])
    const result = next(kind, q, values)
    steps.push({ cycle: i + 1, inputs: values, before: q, after: result.q, note: result.note })
    q = result.q
  }
  return steps
}

// ── Registros sobre un bus ──────────────────────────────────────────────────

export type BusSignal = "READ_A" | "WRITE_A" | "READ_B" | "WRITE_B"
export const BUS_SIGNALS: BusSignal[] = ["READ_A", "WRITE_A", "READ_B", "WRITE_B"]
export const MAX_BUS_BITS = 16

export type BusCycle = { signals: BusSignal[]; external: string | null }

export function parseBusProgram(text: string, bits: number): { ok: true; cycles: BusCycle[] } | { ok: false; error: string } {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean)
  if (lines.length === 0) return { ok: false, error: "Escribe al menos un ciclo." }
  if (lines.length > MAX_CYCLES) return { ok: false, error: `Como mucho ${MAX_CYCLES} ciclos.` }
  const cycles: BusCycle[] = []
  for (const [index, line] of lines.entries()) {
    const signals: BusSignal[] = []
    let external: string | null = null
    for (const token of line.split(/[\s,;]+/).filter(Boolean)) {
      const upper = token.toUpperCase().replace("-", "_")
      if ((BUS_SIGNALS as string[]).includes(upper)) {
        if (!signals.includes(upper as BusSignal)) signals.push(upper as BusSignal)
        continue
      }
      const extern = /^(?:IN|DATO)=([01]+)$/i.exec(token)
      if (extern) {
        if (extern[1].length !== bits) return { ok: false, error: `Ciclo ${index + 1}: el dato externo debe tener ${bits} bits.` }
        external = extern[1]
        continue
      }
      return { ok: false, error: `Ciclo ${index + 1}: «${token}» no es una señal (READ_A, WRITE_A, READ_B, WRITE_B o IN=bits).` }
    }
    cycles.push({ signals, external })
  }
  return { ok: true, cycles }
}

export type BusStep = { cycle: number; signals: BusSignal[]; bus: string; problem: string | null; a: string; b: string; wrote: ("A" | "B")[] }

/** Los registros que tienen `READ` activo ponen su valor en el bus; los que tienen `WRITE` lo copian en el flanco ascendente. */
export function simulateBus(bits: number, a0: string, b0: string, cycles: BusCycle[]): BusStep[] {
  let a = a0
  let b = b0
  const steps: BusStep[] = []
  const high = "z".repeat(bits)
  cycles.forEach((cycle, index) => {
    const drivers: string[] = []
    if (cycle.signals.includes("READ_A")) drivers.push(a)
    if (cycle.signals.includes("READ_B")) drivers.push(b)
    if (cycle.external) drivers.push(cycle.external)
    let bus = high
    let problem: string | null = null
    if (drivers.length === 1) bus = drivers[0]
    else if (drivers.length > 1) {
      if (drivers.every((d) => d === drivers[0])) bus = drivers[0]
      else {
        bus = "x".repeat(bits)
        problem = "Dos fuentes distintas manejan el bus a la vez: cortocircuito."
      }
    }
    const wrote: ("A" | "B")[] = []
    const writes = cycle.signals.filter((s) => s.startsWith("WRITE"))
    if (writes.length > 0 && !problem && bus === high) problem = "Se escribe con el bus en alta impedancia (z): el registro no recibe ningún dato."
    if (!problem && bus !== high) {
      if (writes.includes("WRITE_A")) {
        a = bus
        wrote.push("A")
      }
      if (writes.includes("WRITE_B")) {
        b = bus
        wrote.push("B")
      }
    }
    steps.push({ cycle: index + 1, signals: cycle.signals, bus, problem, a, b, wrote })
  })
  return steps
}
