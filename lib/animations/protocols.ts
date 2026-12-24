import { slidingWindow, type Round } from "../tools/digital/tcp.ts"

// Cálculos de las animaciones de redes de Fundamentos de Computadores y Redes (#685). Las capas y los nombres de lo que
// viaja en cada una son los de los apuntes (TCP/IP con cinco capas).

// --- Sobres dentro de sobres ----------------------------------------------------------------------------------------

export type Layer = { name: string; pdu: string; head: string | null; tail: string | null; bytes: number; down: string; up: string }
export const MESSAGE_BYTES = 100
// De arriba abajo. `bytes`: lo que añade la capa.
export const LAYERS: Layer[] = [
  { name: "Aplicación", pdu: "datos", head: null, tail: null, bytes: 0, down: "Escribe la petición, y ya está. No sabe ni quiere saber cómo se envía.", up: "Le llega la petición tal como se escribió." },
  { name: "Transporte", pdu: "segmento", head: "TCP", tail: null, bytes: 20, down: "Apunta el puerto 80, para que en la otra máquina sepan a qué programa dárselo.", up: "Mira el puerto, comprueba que no falta nada y lo entrega al programa." },
  { name: "Internet", pdu: "datagrama", head: "IP", tail: null, bytes: 20, down: "Apunta la dirección IP de origen y la de destino.", up: "La IP de destino es la suya: quita la cabecera y sube el resto." },
  { name: "Enlace", pdu: "trama", head: "MAC", tail: "FCS", bytes: 18, down: "Apunta la dirección MAC del siguiente aparato y añade al final un código para detectar errores.", up: "Comprueba el código de errores. Si no cuadra, tira la trama." },
  { name: "Física", pdu: "bits", head: null, tail: null, bytes: 0, down: "Convierte los ceros y unos en señales y las manda por el cable.", up: "Mide la señal y recupera los ceros y unos." },
]
export type Envelope = { side: "emisor" | "receptor"; layer: number; heads: string[]; tail: string | null; bytes: number }
// Los pasos: baja por las cinco capas en el emisor y sube por las cinco en el receptor.
export const ENVELOPES: Envelope[] = [...LAYERS.keys(), ...[...LAYERS.keys()].reverse()].map((layer, i) => {
  const side = i < LAYERS.length ? "emisor" : "receptor"
  // Al subir, la capa ya ha recibido el sobre entero y lo abre: se enseña lo que recibe.
  const wrapped = LAYERS.slice(0, layer + 1)
  return {
    side,
    layer,
    heads: wrapped.flatMap(({ head }) => (head ? [head] : [])).reverse(),
    tail: wrapped.find(({ tail }) => tail)?.tail ?? null,
    bytes: MESSAGE_BYTES + wrapped.reduce((total, { bytes }) => total + bytes, 0),
  }
})

// --- De enrutador en enrutador ----------------------------------------------------------------------------------------

export const SOURCE_IP = "156.35.98.77"
export const TARGET_IP = "192.0.2.80"
export const FIRST_TTL = 64
export type Hop = { node: number; link: number | null; from: string; to: string; ttl: number; opened: boolean }
const letter = (i: number) => String.fromCharCode(65 + i)
// Las interfaces se nombran con letras: A es la tuya, B y C las del primer enrutador, D y E las del segundo…
// Los pasos alternan «viaja por el enlace» y «llega a un nodo, que abre la trama».
export function hops(routers: number): Hop[] {
  return Array.from({ length: routers + 1 }, (_, link) => {
    const frame = { from: letter(2 * link), to: letter(2 * link + 1), ttl: FIRST_TTL - link }
    return [
      { ...frame, node: link, link, opened: false },
      { ...frame, node: link + 1, link: null, opened: true },
    ]
  }).flat()
}

// --- Un segmento que se pierde ------------------------------------------------------------------------------------------

export const SEGMENTS = 6
export const SEGMENT_BYTES = 10
export const FIRST_BYTE = 2000
// Las tandas de envío con una ventana de `window` segmentos y el segmento `lost` (de 1 a 6, o 0 si no se pierde ninguno).
export function deliveries(window: number, lost: number): Round[] {
  const result = slidingWindow({ total: SEGMENTS * SEGMENT_BYTES, mss: SEGMENT_BYTES, window: window * SEGMENT_BYTES, lost: lost ? [lost] : [] })
  return result.ok ? result.rounds : []
}
export const MAX_ROUNDS = SEGMENTS + 1
