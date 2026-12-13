// Direcciones IPv4: máscara, red, broadcast, rango de equipos, división en subredes y VLSM.

export const toAddress = (value: number) => [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join(".")
export const toBinary = (value: number) => [24, 16, 8, 0].map((shift) => ((value >>> shift) & 255).toString(2).padStart(8, "0")).join(".")
export const maskOf = (prefix: number) => (prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0)

export function parseAddress(text: string): number | null {
  const parts = text.trim().split(".")
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return null
  return parts.reduce((value, part) => value * 256 + Number(part), 0)
}

// «24», «/24» o «255.255.255.0».
export function parsePrefix(text: string): number | null {
  const clean = text.trim().replace(/^\//, "")
  if (/^\d{1,2}$/.test(clean)) return Number(clean) <= 32 ? Number(clean) : null
  const mask = parseAddress(clean)
  if (mask == null) return null
  const prefix = mask.toString(2).split("1").length - 1
  return maskOf(prefix) === mask ? prefix : null
}

export function subnet(address: number, prefix: number) {
  const mask = maskOf(prefix)
  const network = (address & mask) >>> 0
  const size = 2 ** (32 - prefix)
  const broadcast = network + size - 1
  // /31 (enlaces punto a punto, RFC 3021) y /32 no reservan red ni broadcast.
  const reserved = prefix >= 31 ? 0 : 2
  return { prefix, mask, network, broadcast, size, hosts: size - reserved, first: network + reserved / 2, last: broadcast - reserved / 2 }
}

export function addressKind(address: number): { class: string; scope: string } {
  const first = address >>> 24
  const second = (address >>> 16) & 255
  const letter = first < 128 ? "A" : first < 192 ? "B" : first < 224 ? "C" : first < 240 ? "D (multidifusión)" : "E (reservada)"
  const scope =
    first === 10 || (first === 172 && second >= 16 && second < 32) || (first === 192 && second === 168)
      ? "Privada (RFC 1918)"
      : first === 127
        ? "Bucle local"
        : first === 169 && second === 254
          ? "Enlace local"
          : first >= 224
            ? "Especial"
            : "Pública"
  return { class: letter, scope }
}

// Trozos iguales: el prefijo crece lo necesario para que quepan `count` subredes.
export function split(address: number, prefix: number, count: number) {
  const extra = Math.ceil(Math.log2(Math.max(1, count)))
  const next = prefix + extra
  if (next > 32) return null
  const base = subnet(address, prefix).network
  const size = 2 ** (32 - next)
  return { prefix: next, total: 2 ** extra, subnets: Array.from({ length: Math.min(count, 256) }, (_, i) => subnet(base + i * size, next)) }
}

// VLSM: de mayor a menor, cada red ocupa la potencia de 2 que admite sus equipos más red y broadcast.
export function vlsm(address: number, prefix: number, hosts: number[]) {
  const block = subnet(address, prefix)
  let next = block.network
  const assigned = hosts
    .map((needed, index) => ({ needed, index }))
    .sort((a, b) => b.needed - a.needed || a.index - b.index)
    .map(({ needed, index }) => {
      const size = 2 ** Math.ceil(Math.log2(needed + 2))
      const fits = next + size - 1 <= block.broadcast
      const result = fits ? subnet(next, 32 - Math.log2(size)) : null
      next += size
      return { needed, index, size, subnet: result }
    })
  const used = assigned.reduce((sum, item) => sum + item.size, 0)
  return { assigned, used, available: block.size, fits: used <= block.size }
}
