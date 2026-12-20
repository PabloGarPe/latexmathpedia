// Datagrama IPv4: cabecera de 20 bytes, suma de comprobación y fragmentación por MTU.
import { internetChecksum } from "./errors.ts"

export type HeaderFields = {
  tos: number
  totalLength: number
  id: number
  df: boolean
  mf: boolean
  /** Desplazamiento del fragmento en unidades de 8 bytes. */
  offset: number
  ttl: number
  protocol: number
  source: number
  destination: number
}

export const PROTOCOLS: Record<number, string> = { 1: "ICMP", 2: "IGMP", 6: "TCP", 17: "UDP", 41: "IPv6", 89: "OSPF" }

const be16 = (value: number) => [(value >> 8) & 255, value & 255]
const be32 = (value: number) => [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255]

/** La cabecera sin opciones (IHL = 5) con el campo de suma de comprobación ya calculado. */
export function buildHeader(fields: HeaderFields) {
  const flags = (fields.df ? 2 : 0) + (fields.mf ? 1 : 0)
  const withoutChecksum = [
    0x45,
    fields.tos & 255,
    ...be16(fields.totalLength),
    ...be16(fields.id),
    ...be16((flags << 13) | (fields.offset & 0x1fff)),
    fields.ttl & 255,
    fields.protocol & 255,
    0,
    0,
    ...be32(fields.source),
    ...be32(fields.destination),
  ]
  const { checksum } = internetChecksum(withoutChecksum)
  const bytes = withoutChecksum.slice()
  bytes[10] = checksum >> 8
  bytes[11] = checksum & 255
  return { bytes, checksum, withoutChecksum }
}

export type Fragment = { index: number; offsetUnits: number; offsetBytes: number; dataLength: number; totalLength: number; mf: boolean; from: number; to: number }

export type FragmentResult =
  | { ok: true; needed: boolean; perFragment: number; headerBytes: number; fragments: Fragment[] }
  | { ok: false; error: string }

/**
 * Fragmenta un datagrama de `totalLength` bytes (cabecera de `ihl` palabras incluida) para un enlace de `mtu` bytes.
 * Todos los fragmentos menos el último llevan un múltiplo de 8 bytes de datos.
 */
export function fragment(totalLength: number, ihl: number, mtu: number, options: { df?: boolean; baseOffset?: number; originalMf?: boolean } = {}): FragmentResult {
  const header = ihl * 4
  if (!Number.isInteger(ihl) || ihl < 5 || ihl > 15) return { ok: false, error: "IHL entre 5 y 15 palabras de 32 bits." }
  if (!Number.isInteger(totalLength) || totalLength <= header || totalLength > 65535) return { ok: false, error: `La longitud total debe ir de ${header + 1} a 65535 bytes.` }
  if (!Number.isInteger(mtu) || mtu < header + 8) return { ok: false, error: `Con una cabecera de ${header} bytes la MTU debe ser al menos ${header + 8}.` }
  const data = totalLength - header
  const base = options.baseOffset ?? 0
  if (totalLength <= mtu) {
    return { ok: true, needed: false, perFragment: data, headerBytes: header, fragments: [{ index: 1, offsetUnits: base, offsetBytes: base * 8, dataLength: data, totalLength, mf: options.originalMf ?? false, from: 0, to: data - 1 }] }
  }
  if (options.df) return { ok: false, error: "El bit DF está activo y el datagrama no cabe: el enrutador lo descarta y avisa al origen con un mensaje ICMP." }
  const per = Math.floor((mtu - header) / 8) * 8
  const fragments: Fragment[] = []
  for (let from = 0, index = 1; from < data; from += per, index++) {
    const length = Math.min(per, data - from)
    const last = from + length >= data
    fragments.push({ index, offsetUnits: base + from / 8, offsetBytes: base * 8 + from, dataLength: length, totalLength: header + length, mf: last ? (options.originalMf ?? false) : true, from, to: from + length - 1 })
  }
  return { ok: true, needed: true, perFragment: per, headerBytes: header, fragments }
}
