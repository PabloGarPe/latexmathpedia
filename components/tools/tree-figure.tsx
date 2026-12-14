import { ToolFigure } from "@/components/tools/tool-figure"
import { layoutTree, type BinaryShape } from "@/lib/tools/structures/tree-layout"
import { cn } from "@/lib/utils"

const RADIUS = 18
const LEVEL = 66

export type NodeStyle = { fill: string; stroke: string; text: string }

const PLAIN: NodeStyle = { fill: "fill-card", stroke: "stroke-foreground/70", text: "fill-foreground" }

// Árbol binario en SVG propio, al ancho real: los nodos van por posición de inorden y, si no caben, el dibujo
// se desplaza en horizontal. `sub` es el rótulo pequeño bajo el nodo (el factor de equilibrio, por ejemplo).
export function TreeFigure<T extends BinaryShape<T> & { key: number }>({
  root,
  label,
  caption,
  style,
  sub,
  marked,
  empty = "Árbol vacío",
}: {
  root: T | null
  label: string
  caption?: React.ReactNode
  style?: (node: T) => NodeStyle
  sub?: (node: T) => string | null
  marked?: (node: T) => boolean
  empty?: string
}) {
  const { nodes, width: count, depth } = layoutTree(root)
  return (
    <ToolFigure caption={caption ?? label} captionHidden={!caption}>
      {({ width, compact }) => {
        const gap = compact ? 38 : 46
        const needed = count * gap + 24
        const svgWidth = Math.max(width, needed)
        const offset = (svgWidth - count * gap) / 2 + gap / 2
        const height = Math.max(depth, 1) * LEVEL + 12
        const X = (x: number) => offset + x * gap
        const Y = (d: number) => RADIUS + 6 + d * LEVEL
        return (
          <div className="overflow-x-auto">
            <svg width={svgWidth} height={height} role="img" aria-label={label} className="block">
              <title>{label}</title>
              {count === 0 && (
                <text x={svgWidth / 2} y={height / 2} textAnchor="middle" fontSize="12" className="fill-muted-foreground">
                  {empty}
                </text>
              )}
              {nodes.map((placed, i) =>
                placed.parent !== null ? (
                  <line key={`e${i}`} x1={X(nodes[placed.parent].x)} y1={Y(nodes[placed.parent].depth)} x2={X(placed.x)} y2={Y(placed.depth)} strokeWidth="1.5" className="stroke-muted-foreground" />
                ) : null,
              )}
              {nodes.map((placed, i) => {
                const node = placed.node
                const look = style ? style(node) : PLAIN
                const note = sub?.(node)
                const isMarked = marked?.(node)
                return (
                  <g key={`n${i}`}>
                    <circle cx={X(placed.x)} cy={Y(placed.depth)} r={RADIUS} strokeWidth={isMarked ? 3 : 1.5} className={cn(look.fill, isMarked ? "stroke-orange-500" : look.stroke)} />
                    <text x={X(placed.x)} y={Y(placed.depth) + 4} textAnchor="middle" fontSize="12" fontWeight="600" className={look.text}>
                      {node.key}
                    </text>
                    {note && (
                      <text x={X(placed.x)} y={Y(placed.depth) + RADIUS + 14} textAnchor="middle" fontSize="12" className="fill-muted-foreground">
                        {note}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
          </div>
        )
      }}
    </ToolFigure>
  )
}
