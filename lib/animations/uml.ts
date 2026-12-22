import { Graph, layout } from "@dagrejs/dagre"

// Diagrama de clases de un paso de `<CodeSteps>`, escrito con un subconjunto de PlantUML:
//   interface Canal {
//     + enviar(texto)
//   }
//   abstract class Avisador {
//     # {abstract} crearCanal()
//   }
//   AvisadorEmail --|> Avisador      hereda          ..|>  implementa
//   Avisador ..> Canal : usa         depende         -->   conoce
//   Pedido *-- Linea                 compuesto de    o--   agrega
// La colocación se calcula en el servidor con dagre: al navegador solo llegan coordenadas.

export type UmlKind = "class" | "abstract" | "interface" | "enum"
export type UmlRelationKind = "extends" | "implements" | "dependency" | "association" | "composition" | "aggregation"
export type UmlMember = { text: string; abstract: boolean; static: boolean }
export type UmlClass = { name: string; kind: UmlKind; members: UmlMember[] }
export type UmlRelation = { from: string; to: string; kind: UmlRelationKind; label: string }
export type UmlDiagram = { classes: UmlClass[]; relations: UmlRelation[] }

export type UmlBox = { name: string; kind: UmlKind; members: (UmlMember & { fresh: boolean })[]; x: number; y: number; width: number; height: number; state: "new" | "changed" | null }
export type UmlEdge = { kind: UmlRelationKind; points: [number, number][]; label: string; labelAt: [number, number] | null; fresh: boolean }
export type UmlFrame = { boxes: UmlBox[]; edges: UmlEdge[]; description: string }
export type UmlAnimation = { width: number; height: number; frames: UmlFrame[] }

const DECLARATION = /^(abstract class|abstract|class|interface|enum)\s+([^\s{]+)\s*(\{)?$/
const RELATION = /^(\S+)\s+(--\|>|\.\.\|>|<\|--|<\|\.\.|-->|\.\.>|\*--|o--)\s+([^\s:]+)(?:\s*:\s*(.+))?$/
const ARROWS: Record<string, { kind: UmlRelationKind; reversed?: boolean }> = {
  "--|>": { kind: "extends" },
  "..|>": { kind: "implements" },
  "<|--": { kind: "extends", reversed: true },
  "<|..": { kind: "implements", reversed: true },
  "-->": { kind: "association" },
  "..>": { kind: "dependency" },
  "*--": { kind: "composition" },
  "o--": { kind: "aggregation" },
}

export function parseUml(source: string): UmlDiagram {
  const classes = new Map<string, UmlClass>()
  const relations: UmlRelation[] = []
  let open: UmlClass | null = null

  for (const raw of source.split("\n")) {
    const line = raw.trim()
    if (!line) continue
    if (open) {
      if (line === "}") open = null
      else open.members.push({ text: line.replace(/\{(abstract|static)\}\s*/g, ""), abstract: line.includes("{abstract}"), static: line.includes("{static}") })
      continue
    }
    const declaration = DECLARATION.exec(line)
    if (declaration) {
      const item: UmlClass = { name: declaration[2], kind: declaration[1].replace(" class", "") as UmlKind, members: [] }
      classes.set(item.name, item)
      if (declaration[3]) open = item
      continue
    }
    const relation = RELATION.exec(line)
    if (!relation) throw new Error(`UML: no se entiende la línea «${line}»`)
    const { kind, reversed } = ARROWS[relation[2]]
    const [from, to] = reversed ? [relation[3], relation[1]] : [relation[1], relation[3]]
    relations.push({ from, to, kind, label: relation[4]?.trim() ?? "" })
  }
  if (open) throw new Error(`UML: falta la llave de cierre de «${open.name}»`)
  for (const name of relations.flatMap(({ from, to }) => [from, to])) {
    if (!classes.has(name)) throw new Error(`UML: «${name}» sale en una relación pero no está declarada`)
  }
  return { classes: [...classes.values()], relations }
}

// Medidas del texto monoespaciado a 12 px con el que se dibuja.
export const UML = { char: 7.25, paddingX: 10, name: 24, stereotype: 14, member: 17, gap: 6 }

export const headerHeight = (kind: UmlKind) => UML.name + (kind === "interface" || kind === "enum" ? UML.stereotype : 0)

function sizeOf({ name, kind, members }: UmlClass) {
  const longest = Math.max(name.length, kind === "interface" ? 11 : 0, ...members.map((member) => member.text.length))
  return { width: Math.ceil(longest * UML.char + 2 * UML.paddingX), height: headerHeight(kind) + (members.length ? members.length * UML.member + UML.gap : 0) }
}

const VERBS: Record<UmlRelationKind, string> = {
  extends: "hereda de",
  implements: "implementa",
  dependency: "depende de",
  association: "conoce a",
  composition: "se compone de",
  aggregation: "agrega",
}

const describe = ({ classes, relations }: UmlDiagram) =>
  `Diagrama de clases con ${classes.map(({ name }) => name).join(", ")}. ${relations.map(({ from, to, kind }) => `${from} ${VERBS[kind]} ${to}.`).join(" ")}`.trim()

const relationKey = ({ from, to, kind }: UmlRelation) => `${from} ${kind} ${to}`

function place(diagram: UmlDiagram) {
  const graph = new Graph({ multigraph: true })
  graph.setGraph({ rankdir: "TB", nodesep: 18, ranksep: 44, marginx: 4, marginy: 4 })
  for (const item of diagram.classes) graph.setNode(item.name, sizeOf(item))
  // La clase padre y la interfaz van arriba, así que esas relaciones se colocan al revés de como apuntan.
  const upwards = (kind: UmlRelationKind) => kind === "extends" || kind === "implements"
  diagram.relations.forEach(({ from, to, kind, label }, index) => {
    const [top, bottom] = upwards(kind) ? [to, from] : [from, to]
    graph.setEdge(top, bottom, label ? { width: label.length * 6.6 + 6, height: 14, labelpos: "c" } : {}, String(index))
  })
  layout(graph)
  return {
    width: graph.graph().width ?? 0,
    height: graph.graph().height ?? 0,
    node: (name: string) => graph.node(name) as { x: number; y: number; width: number; height: number },
    edge: ({ from, to, kind }: UmlRelation, index: number) => {
      const edge = graph.edge(...((upwards(kind) ? [to, from] : [from, to]) as [string, string]), String(index)) as { points: { x: number; y: number }[]; x?: number; y?: number }
      return { ...edge, points: upwards(kind) ? [...edge.points].reverse() : edge.points }
    },
  }
}

// Un fotograma por paso. Todos comparten lienzo (el del diagrama más grande) y cada uno va centrado a lo ancho.
export function animateUml(diagrams: UmlDiagram[]): UmlAnimation {
  const placed = diagrams.map(place)
  const width = Math.ceil(Math.max(...placed.map((item) => item.width)))
  const height = Math.ceil(Math.max(...placed.map((item) => item.height)))
  const round = (value: number) => Math.round(value * 10) / 10

  const frames = diagrams.map((diagram, step): UmlFrame => {
    const before = step > 0 ? diagrams[step - 1] : null
    const shift = (width - placed[step].width) / 2
    const known = new Set(before?.relations.map(relationKey))
    return {
      description: describe(diagram),
      boxes: diagram.classes.map((item) => {
        const old = before?.classes.find(({ name }) => name === item.name)
        const oldMembers = new Set(old?.members.map((member) => JSON.stringify(member)))
        const members = item.members.map((member) => ({ ...member, fresh: !!old && !oldMembers.has(JSON.stringify(member)) }))
        const changed = !!old && (old.kind !== item.kind || old.members.length !== members.length || members.some(({ fresh }) => fresh))
        const node = placed[step].node(item.name)
        return {
          name: item.name,
          kind: item.kind,
          members,
          x: round(node.x - node.width / 2 + shift),
          y: round(node.y - node.height / 2),
          width: node.width,
          height: node.height,
          state: before && !old ? "new" : changed ? "changed" : null,
        }
      }),
      edges: diagram.relations.map((relation, index) => {
        const edge = placed[step].edge(relation, index)
        return {
          kind: relation.kind,
          label: relation.label,
          points: edge.points.map(({ x, y }): [number, number] => [round(x + shift), round(y)]),
          labelAt: relation.label && edge.x !== undefined && edge.y !== undefined ? [round(edge.x + shift), round(edge.y)] : null,
          fresh: !!before && !known.has(relationKey(relation)),
        }
      }),
    }
  })
  return { width, height, frames }
}
