// TCP: apretón de manos en tres pasos, cierre y ventana deslizante con retransmisión «el segmento y los siguientes».

export type Flag = "SYN" | "ACK" | "FIN"
export type Segment = { from: "A" | "B"; to: "A" | "B"; flags: Flag[]; seq: number; ack: number | null; length: number; note: string }

const MOD = 2 ** 32
const wrap = (n: number) => ((n % MOD) + MOD) % MOD

/** SYN y FIN consumen un número de secuencia cada uno; los datos, uno por byte. */
export function connection(x: number, y: number, bytesAB: number, bytesBA: number): Segment[] {
  const segments: Segment[] = [
    { from: "A", to: "B", flags: ["SYN"], seq: x, ack: null, length: 0, note: "A pide la conexión con un número de secuencia inicial X" },
    { from: "B", to: "A", flags: ["SYN", "ACK"], seq: y, ack: wrap(x + 1), length: 0, note: "B acepta (ACK = X + 1) y abre su sentido con Y" },
    { from: "A", to: "B", flags: ["ACK"], seq: wrap(x + 1), ack: wrap(y + 1), length: 0, note: "A confirma (ACK = Y + 1): conexión en los dos sentidos (full-duplex)" },
  ]
  let a = wrap(x + 1)
  let b = wrap(y + 1)
  if (bytesAB > 0) {
    segments.push({ from: "A", to: "B", flags: ["ACK"], seq: a, ack: b, length: bytesAB, note: `A envía ${bytesAB} bytes: el siguiente número de secuencia de A será ${wrap(a + bytesAB)}` })
    a = wrap(a + bytesAB)
    segments.push({ from: "B", to: "A", flags: ["ACK"], seq: b, ack: a, length: 0, note: `B confirma: espera el byte ${a}` })
  }
  if (bytesBA > 0) {
    segments.push({ from: "B", to: "A", flags: ["ACK"], seq: b, ack: a, length: bytesBA, note: `B envía ${bytesBA} bytes` })
    b = wrap(b + bytesBA)
    segments.push({ from: "A", to: "B", flags: ["ACK"], seq: a, ack: b, length: 0, note: `A confirma: espera el byte ${b}` })
  }
  segments.push({ from: "A", to: "B", flags: ["FIN", "ACK"], seq: a, ack: b, length: 0, note: "A ha terminado de enviar y quiere cerrar" })
  segments.push({ from: "B", to: "A", flags: ["ACK"], seq: b, ack: wrap(a + 1), length: 0, note: "B confirma el FIN de A" })
  segments.push({ from: "B", to: "A", flags: ["FIN", "ACK"], seq: b, ack: wrap(a + 1), length: 0, note: "B también termina" })
  segments.push({ from: "A", to: "B", flags: ["ACK"], seq: wrap(a + 1), ack: wrap(b + 1), length: 0, note: "A confirma el FIN de B: conexión cerrada" })
  return segments
}

export type WindowConfig = { total: number; mss: number; window: number; lost: number[] }

export type SentSegment = { index: number; from: number; to: number; status: "recibido" | "perdido" | "descartado"; retransmission: boolean }

export type Round = {
  round: number
  base: number
  /** Primer byte que la ventana no permite enviar todavía. */
  limit: number
  sent: SentSegment[]
  ack: number
  newBase: number
  timeout: boolean
}

export const MAX_SEGMENTS = 200

export function slidingWindow(config: WindowConfig): { ok: true; segments: number; rounds: Round[] } | { ok: false; error: string } {
  const { total, mss, window, lost } = config
  if (!Number.isInteger(total) || total < 1) return { ok: false, error: "Los bytes a enviar deben ser un entero positivo." }
  if (!Number.isInteger(mss) || mss < 1) return { ok: false, error: "El tamaño de segmento (MSS) debe ser un entero positivo." }
  if (!Number.isInteger(window) || window < mss) return { ok: false, error: "La ventana debe permitir al menos un segmento (≥ MSS)." }
  const segments = Math.ceil(total / mss)
  if (segments > MAX_SEGMENTS) return { ok: false, error: `Salen ${segments} segmentos; como mucho ${MAX_SEGMENTS}.` }
  const lostOnce = new Set(lost.filter((n) => n >= 1 && n <= segments))
  const everSent = new Set<number>()
  const rounds: Round[] = []
  let base = 0
  while (base < total && rounds.length < 4 * segments + 4) {
    const limit = Math.min(total, base + window)
    const sent: SentSegment[] = []
    let ack = base
    let gap = false
    for (let from = base; from < total; from += mss) {
      const to = Math.min(from + mss, total)
      if (to > limit) break
      const index = from / mss + 1
      const retransmission = everSent.has(index)
      everSent.add(index)
      let status: SentSegment["status"]
      if (lostOnce.has(index)) {
        lostOnce.delete(index)
        status = "perdido"
        gap = true
      } else if (gap) {
        status = "descartado"
      } else {
        status = "recibido"
        ack = to
      }
      sent.push({ index, from, to: to - 1, status, retransmission })
    }
    rounds.push({ round: rounds.length + 1, base, limit, sent, ack, newBase: ack, timeout: gap })
    base = ack
  }
  return { ok: true, segments, rounds }
}
