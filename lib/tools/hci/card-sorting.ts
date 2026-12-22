// Card sorting abierto: matriz de similitud entre tarjetas y agrupación jerárquica (enlace medio).
// Cada participante agrupa las tarjetas; dos tarjetas son tanto más parecidas cuantos más participantes las ponen juntas.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_CARDS = 40
export const MAX_PARTICIPANTS = 80

export type Participant = { groups: { name: string; cards: string[] }[] }

// Un participante por bloque (separados por una línea «---» o en blanco) y un grupo por línea: «Nombre: tarjeta, tarjeta».
export function parseSorts(text: string): Parsed<Participant[]> {
  const blocks = text
    .split(/\n\s*(?:---+)?\s*\n/)
    .map((block) => block.split("\n").map((line) => line.trim()).filter(Boolean))
    .filter((lines) => lines.length)
  if (blocks.length === 0) return { ok: false, error: "Escribe la clasificación de al menos un participante." }
  if (blocks.length > MAX_PARTICIPANTS) return { ok: false, error: `Hay más de ${MAX_PARTICIPANTS} participantes.` }
  const participants: Participant[] = []
  for (const [index, lines] of blocks.entries()) {
    const seen = new Set<string>()
    const groups: Participant["groups"] = []
    for (const line of lines) {
      const colon = line.indexOf(":")
      if (colon < 0) return { ok: false, error: `Participante ${index + 1}: «${line}» no tiene la forma «Grupo: tarjeta, tarjeta».` }
      const cards = line
        .slice(colon + 1)
        .split(",")
        .map((card) => card.trim())
        .filter(Boolean)
      if (cards.length === 0) return { ok: false, error: `Participante ${index + 1}: el grupo «${line.slice(0, colon).trim()}» está vacío.` }
      for (const card of cards) {
        const key = card.toLowerCase()
        if (seen.has(key)) return { ok: false, error: `Participante ${index + 1}: la tarjeta «${card}» está en dos grupos.` }
        seen.add(key)
      }
      groups.push({ name: line.slice(0, colon).trim(), cards })
    }
    participants.push({ groups })
  }
  return { ok: true, value: participants }
}

export type Merge = { left: number[]; right: number[]; similarity: number }

export type CardSortingResult = {
  cards: string[]
  // similarity[i][j]: fracción de participantes (0–1) que pusieron juntas las tarjetas i y j.
  similarity: number[][]
  merges: Merge[]
  groupsPerParticipant: number
  // Participantes que no clasificaron alguna tarjeta (cuentan como tarjeta sola).
  incomplete: number
}

export function analyzeSorts(participants: Participant[]): Parsed<CardSortingResult> {
  const names = new Map<string, string>()
  for (const participant of participants) for (const group of participant.groups) for (const card of group.cards) if (!names.has(card.toLowerCase())) names.set(card.toLowerCase(), card)
  const cards = [...names.values()]
  if (cards.length < 2) return { ok: false, error: "Hacen falta al menos dos tarjetas distintas." }
  if (cards.length > MAX_CARDS) return { ok: false, error: `Hay ${cards.length} tarjetas: el máximo son ${MAX_CARDS}.` }
  const index = new Map(cards.map((card, i) => [card.toLowerCase(), i]))
  const n = cards.length
  const together = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  let groupCount = 0
  let incomplete = 0
  for (const participant of participants) {
    let placed = 0
    for (const group of participant.groups) {
      groupCount++
      const ids = group.cards.map((card) => index.get(card.toLowerCase())!)
      placed += ids.length
      for (const a of ids) for (const b of ids) if (a !== b) together[a][b]++
    }
    if (placed < n) incomplete++
  }
  const total = participants.length
  const similarity = together.map((row, i) => row.map((count, j) => (i === j ? 1 : count / total)))

  // Enlace medio (UPGMA): se une siempre el par de grupos con mayor similitud media; los empates, por orden.
  let clusters: number[][] = cards.map((_, i) => [i])
  const merges: Merge[] = []
  const average = (a: number[], b: number[]) => a.reduce((sum, i) => sum + b.reduce((inner, j) => inner + similarity[i][j], 0), 0) / (a.length * b.length)
  while (clusters.length > 1) {
    let best = { i: 0, j: 1, value: -1 }
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const value = average(clusters[i], clusters[j])
        if (value > best.value + 1e-12) best = { i, j, value }
      }
    }
    merges.push({ left: clusters[best.i], right: clusters[best.j], similarity: best.value })
    const merged = [...clusters[best.i], ...clusters[best.j]].sort((x, y) => x - y)
    clusters = clusters.filter((_, k) => k !== best.i && k !== best.j)
    clusters.push(merged)
  }
  return { ok: true, value: { cards, similarity, merges, groupsPerParticipant: groupCount / total, incomplete } }
}

// Grupos propuestos: se aplican las uniones cuya similitud media llega al umbral.
export function groupsAt(result: CardSortingResult, threshold: number): number[][] {
  let clusters: number[][] = result.cards.map((_, i) => [i])
  for (const merge of result.merges) {
    if (merge.similarity + 1e-12 < threshold) continue
    const key = (ids: number[]) => ids.join(",")
    const left = clusters.find((cluster) => key(cluster) === key(merge.left))
    const right = clusters.find((cluster) => key(cluster) === key(merge.right))
    if (!left || !right) continue
    clusters = [...clusters.filter((cluster) => cluster !== left && cluster !== right), [...left, ...right].sort((x, y) => x - y)]
  }
  return clusters.sort((a, b) => b.length - a.length || a[0] - b[0])
}
