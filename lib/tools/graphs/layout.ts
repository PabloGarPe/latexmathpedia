// Disposición y trazado de diagramas de nodos y flechas (autómatas, grafos, árboles). Puro: recibe nodos, aristas y
// el ancho disponible y devuelve las posiciones, los radios y el trazado SVG de cada arista (rectas, curvas para
// separar las de ida y vuelta, y bucles). Lo dibuja `components/tools/graph-drawing.tsx`.

export type DiagramNode = {
  id: string
  // Lo que se escribe dentro (por omisión, el id).
  label?: string
  // Estado de aceptación: doble círculo.
  final?: boolean
  // Estado inicial: flecha de entrada.
  start?: boolean
  // Índice de color (coloreado de grafos).
  color?: number
  highlighted?: boolean
}

export type DiagramEdge = { from: string; to: string; label?: string; highlighted?: boolean }

export type LayoutKind = "circle" | "layers" | "tree"

export type PlacedNode = DiagramNode & { x: number; y: number; r: number }

export type PlacedEdge = {
  key: string
  from: string
  to: string
  // Trazado SVG listo para `<path d>`.
  d: string
  label: string | null
  labelX: number
  labelY: number
  highlighted: boolean
  loop: boolean
}

export type Placed = {
  kind: LayoutKind
  width: number
  height: number
  nodes: PlacedNode[]
  edges: PlacedEdge[]
  // Flecha de entrada al estado inicial: de (x1, y1) a (x2, y2).
  startArrow: { x1: number; y1: number; x2: number; y2: number } | null
}

type Point = { x: number; y: number }

const LOOP_REACH = 36
// Espacio sobre el nodo (o alrededor, en el círculo) para un bucle con su etiqueta.
const HEADROOM = 54
// Más capas que estas y el dibujo por capas sería una tira interminable.
const MAX_LAYERS = 24

export const nodeRadius = (node: DiagramNode) => Math.min(42, Math.max(18, Math.ceil(Array.from(node.label ?? node.id).length * 3.7) + 10))

const length = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
const unit = (a: Point, b: Point): Point => {
  const d = length(a, b) || 1
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d }
}

// Distancia de un punto a un segmento.
function distanceToSegment(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const square = dx * dx + dy * dy
  const t = square === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / square))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

// Capas por anchura desde `start` (y desde el primer nodo sin visitar, para los demás componentes).
function bfsLayers(ids: string[], edges: DiagramEdge[], directed: boolean, start: string): Map<string, number> {
  const next = new Map<string, string[]>(ids.map((id) => [id, []]))
  for (const edge of edges) {
    next.get(edge.from)?.push(edge.to)
    if (!directed) next.get(edge.to)?.push(edge.from)
  }
  const layer = new Map<string, number>()
  const roots = [start, ...ids]
  for (const root of roots) {
    if (layer.has(root) || !next.has(root)) continue
    layer.set(root, 0)
    const queue = [root]
    for (let cursor = 0; cursor < queue.length; cursor++) {
      for (const target of next.get(queue[cursor]) ?? []) {
        if (!layer.has(target)) {
          layer.set(target, (layer.get(queue[cursor]) as number) + 1)
          queue.push(target)
        }
      }
    }
  }
  return layer
}

export function layoutDiagram({
  nodes,
  edges,
  directed,
  kind,
  width,
  startId,
  labelSeparator = ", ",
}: {
  nodes: DiagramNode[]
  edges: DiagramEdge[]
  directed: boolean
  kind: LayoutKind
  width: number
  startId?: string
  // Entre las etiquetas de las aristas que se unen en una.
  labelSeparator?: string
}): Placed {
  const known = new Set(nodes.map((node) => node.id))
  const usable = edges.filter((edge) => known.has(edge.from) && known.has(edge.to))
  const radius = new Map(nodes.map((node) => [node.id, nodeRadius(node)]))
  const rMax = Math.max(18, ...radius.values())
  const root = startId ?? nodes.find((node) => node.start)?.id ?? nodes[0]?.id ?? ""
  const hasStart = nodes.some((node) => node.start)
  const position = new Map<string, Point>()
  let height = 0
  let used: LayoutKind = kind
  let size = width

  const placeCircle = () => {
    used = "circle"
    const n = nodes.length
    const margin = rMax + HEADROOM
    const minRadius = n <= 1 ? 0 : (n * (2 * rMax + 16)) / (2 * Math.PI)
    const available = (width - 2 * margin) / 2
    const ring = n === 1 ? 0 : n === 2 ? Math.max(60, Math.min(available, 90)) : Math.max(minRadius, Math.min(available, 70 + 18 * n, 260))
    size = Math.max(width, 2 * (ring + margin))
    height = 2 * (ring + margin)
    const cx = size / 2
    const cy = height / 2
    nodes.forEach((node, i) => {
      // El primero a la izquierda y de ahí en el sentido de las agujas del reloj.
      const angle = Math.PI + (2 * Math.PI * i) / n
      position.set(node.id, { x: cx + ring * Math.cos(angle), y: cy + ring * Math.sin(angle) })
    })
  }

  const placeLayers = () => {
    const layerOf = bfsLayers(
      nodes.map((node) => node.id),
      usable,
      directed,
      root,
    )
    const columns: string[][] = []
    for (const node of nodes) {
      const layer = layerOf.get(node.id) ?? 0
      ;(columns[layer] ??= []).push(node.id)
    }
    const count = columns.length
    const gap = 2 * rMax + 30
    const left = rMax + (hasStart ? 44 : 14)
    const needed = left + (count - 1) * gap + rMax + 14
    // Si las capas no caben en el ancho, el dibujo se hace más ancho (y se desplaza); solo una cadena
    // larguísima pasa al círculo.
    if (count > MAX_LAYERS) {
      placeCircle()
      return
    }
    used = "layers"
    size = Math.max(width, needed)
    const step = count > 1 ? Math.min(180, (size - left - rMax - 14) / (count - 1)) : 0
    const rows = Math.max(...columns.map((column) => column.length))
    const rowGap = 2 * rMax + 30
    const top = rMax + HEADROOM
    height = top + (rows - 1) * rowGap + rMax + 24
    columns.forEach((column, layer) => {
      const offset = ((rows - column.length) * rowGap) / 2
      column.forEach((id, i) => position.set(id, { x: left + layer * step, y: top + offset + i * rowGap }))
    })
  }

  const placeTree = () => {
    used = "tree"
    const children = new Map<string, string[]>(nodes.map((node) => [node.id, []]))
    const hasParent = new Set<string>()
    for (const edge of usable) {
      if (!hasParent.has(edge.to) && edge.from !== edge.to) {
        children.get(edge.from)?.push(edge.to)
        hasParent.add(edge.to)
      }
    }
    const roots = [root, ...nodes.map((node) => node.id).filter((id) => !hasParent.has(id) && id !== root)].filter((id, i, all) => !!id && all.indexOf(id) === i)
    const depthOf = new Map<string, number>()
    const slot = new Map<string, number>()
    let leaf = 0
    const visit = (id: string, depth: number) => {
      depthOf.set(id, depth)
      const kids = (children.get(id) ?? []).filter((kid) => !depthOf.has(kid))
      if (kids.length === 0) {
        slot.set(id, leaf++)
        return
      }
      kids.forEach((kid) => visit(kid, depth + 1))
      slot.set(id, ((slot.get(kids[0]) as number) + (slot.get(kids[kids.length - 1]) as number)) / 2)
    }
    roots.forEach((id) => !depthOf.has(id) && visit(id, 0))
    nodes.forEach((node) => !depthOf.has(node.id) && visit(node.id, 0))
    const leaves = Math.max(1, leaf)
    const spacing = 2 * rMax + 14
    size = Math.max(width, leaves * spacing + 2 * rMax)
    const levels = Math.max(...depthOf.values()) + 1
    const levelGap = 2 * rMax + 26
    height = (levels - 1) * levelGap + 2 * rMax + HEADROOM + 24
    const usableWidth = size - 2 * (rMax + 8)
    for (const node of nodes) {
      const s = slot.get(node.id) as number
      position.set(node.id, {
        x: leaves === 1 ? size / 2 : rMax + 8 + (s / (leaves - 1)) * usableWidth,
        y: rMax + HEADROOM + (depthOf.get(node.id) as number) * levelGap,
      })
    }
  }

  if (nodes.length === 0) return { kind, width, height: 0, nodes: [], edges: [], startArrow: null }
  if (kind === "circle") placeCircle()
  else if (kind === "layers") placeLayers()
  else placeTree()

  const placedNodes: PlacedNode[] = nodes.map((node) => ({ ...node, ...(position.get(node.id) as Point), r: radius.get(node.id) as number }))
  const byId = new Map(placedNodes.map((node) => [node.id, node]))
  const center: Point = { x: size / 2, y: height / 2 }

  // Aristas con el mismo origen y destino (o, sin dirección, el mismo par) se dibujan una vez con las etiquetas juntas.
  type Merged = { key: string; from: string; to: string; labels: string[]; highlighted: boolean }
  const merged = new Map<string, Merged>()
  for (const edge of usable) {
    const key = directed || edge.from === edge.to ? `${edge.from}\u0000${edge.to}` : [edge.from, edge.to].sort().join("\u0000")
    const entry = merged.get(key) ?? { key, from: edge.from, to: edge.to, labels: [], highlighted: false }
    if (edge.label && !entry.labels.includes(edge.label)) entry.labels.push(edge.label)
    entry.highlighted ||= !!edge.highlighted
    merged.set(key, entry)
  }

  const placedEdges: PlacedEdge[] = []
  const labelBoxes: { x: number; y: number; halfWidth: number }[] = []
  const layerIndex = new Map<string, number>()
  if (used === "layers") bfsLayers(nodes.map((node) => node.id), usable, directed, root).forEach((layer, id) => layerIndex.set(id, layer))

  for (const edge of merged.values()) {
    const a = byId.get(edge.from) as PlacedNode
    const b = byId.get(edge.to) as PlacedNode
    const label = edge.labels.length > 0 ? edge.labels.join(labelSeparator) : null
    if (edge.from === edge.to) {
      // Bucle: un lazo hacia fuera (hacia arriba, salvo en el círculo, donde sale en la dirección del radio).
      const outward = used === "circle" && nodes.length > 1 ? Math.atan2(a.y - center.y, a.x - center.x) : -Math.PI / 2
      const spread = 0.55
      const point = (angle: number, reach: number): Point => ({ x: a.x + reach * Math.cos(angle), y: a.y + reach * Math.sin(angle) })
      const s = point(outward - spread, a.r)
      const e = point(outward + spread, a.r + 1)
      const c1 = point(outward - spread * 0.55, a.r + LOOP_REACH * 1.15)
      const c2 = point(outward + spread * 0.55, a.r + LOOP_REACH * 1.15)
      const tip = point(outward, a.r + LOOP_REACH * 0.85 + 7)
      placedEdges.push({
        key: edge.key,
        from: edge.from,
        to: edge.to,
        d: `M${s.x.toFixed(1)} ${s.y.toFixed(1)} C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${e.x.toFixed(1)} ${e.y.toFixed(1)}`,
        label,
        labelX: tip.x,
        labelY: tip.y,
        highlighted: edge.highlighted,
        loop: true,
      })
      continue
    }

    // Curvatura (desplazamiento del punto medio, en píxeles, hacia la izquierda de a → b).
    let bend = 0
    const reverse = directed && merged.has(`${edge.to}\u0000${edge.from}`)
    if (reverse) bend = 26
    else if (used === "layers" && Math.abs((layerIndex.get(edge.from) ?? 0) - (layerIndex.get(edge.to) ?? 0)) !== 1) bend = 34
    // Una recta que pasa por encima de otro nodo se curva para esquivarlo.
    if (bend === 0) {
      const blocked = placedNodes.some((node) => node !== a && node !== b && distanceToSegment(node, a, b) < node.r + 5)
      if (blocked) bend = 34
    }
    const dir = unit(a, b)
    const normal = { x: dir.y, y: -dir.x }
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    // Si la curva elegida tampoco está libre, se prueba por el otro lado.
    const control = (offset: number): Point => ({ x: mid.x + normal.x * offset * 2, y: mid.y + normal.y * offset * 2 })
    const curveHits = (offset: number) => {
      const c = control(offset)
      const sample = (t: number): Point => ({
        x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
        y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
      })
      return placedNodes.some((node) => node !== a && node !== b && [0.25, 0.4, 0.5, 0.6, 0.75].some((t) => length(node, sample(t)) < node.r + 3))
    }
    if (bend !== 0 && !reverse && curveHits(bend) && !curveHits(-bend)) bend = -bend
    const c = control(bend)
    const start = unit(a, c)
    const end = unit(b, c)
    const s = { x: a.x + start.x * a.r, y: a.y + start.y * a.r }
    const e = { x: b.x + end.x * b.r, y: b.y + end.y * b.r }
    // La etiqueta, un poco por fuera de la línea (por arriba si es recta), en el centro o, si ahí pisa
    // otra (dos aristas que se cruzan en el centro de un círculo), deslizada a lo largo de la curva.
    const side = bend !== 0 ? Math.sign(bend) : normal.y <= 0 ? 1 : -1
    const labelAt = (t: number): Point => ({
      x: (1 - t) * (1 - t) * s.x + 2 * (1 - t) * t * c.x + t * t * e.x + normal.x * 9 * side,
      y: (1 - t) * (1 - t) * s.y + 2 * (1 - t) * t * c.y + t * t * e.y + normal.y * 9 * side,
    })
    const halfWidth = label ? label.length * 3.6 + 4 : 0
    const free = (p: Point) => labelBoxes.every((box) => Math.abs(box.x - p.x) > box.halfWidth + halfWidth || Math.abs(box.y - p.y) > 14)
    const labelPoint = label ? ([0.5, 0.35, 0.65, 0.25, 0.75].map(labelAt).find(free) ?? labelAt(0.5)) : labelAt(0.5)
    if (label) labelBoxes.push({ ...labelPoint, halfWidth })
    placedEdges.push({
      key: edge.key,
      from: edge.from,
      to: edge.to,
      d: `M${s.x.toFixed(1)} ${s.y.toFixed(1)} Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${e.x.toFixed(1)} ${e.y.toFixed(1)}`,
      label,
      labelX: labelPoint.x,
      labelY: labelPoint.y,
      highlighted: edge.highlighted,
      loop: false,
    })
  }

  // Las curvas y sus etiquetas pueden pasar del borde de abajo: se ensancha el dibujo lo justo.
  height = Math.max(height, ...placedEdges.filter((edge) => edge.label).map((edge) => edge.labelY + 12), ...placedEdges.map(() => 0))

  const startNode = placedNodes.find((node) => node.start)
  const startArrow = startNode ? { x1: startNode.x - startNode.r - 30, y1: startNode.y, x2: startNode.x - startNode.r, y2: startNode.y } : null
  return { kind: used, width: size, height: Math.max(height, 60), nodes: placedNodes, edges: placedEdges, startArrow }
}

