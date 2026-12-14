import { ToolFigure } from "@/components/tools/tool-figure"
import { formatNumber } from "@/lib/tools/format"
import type { RecursionTree } from "@/lib/tools/algorithms/recurrence"

// Los primeros niveles del árbol de recursión: un nodo por subproblema con lo que cuesta él solo (f del
// tamaño) y, a la izquierda, el nivel y el coste total del nivel. Si hay más de 3 hijos se dibujan 3 y «…».
const SHOWN_LEVELS = 3
const MAX_DRAWN = 3

export function RecursionTreeFigure({ tree, a, label }: { tree: RecursionTree; a: number; label: string }) {
  const drawn = Math.min(tree.depth + 1, SHOWN_LEVELS)
  const children = a > MAX_DRAWN ? MAX_DRAWN + 1 : a
  return (
    <ToolFigure caption="Cada nodo muestra lo que cuesta ese subproblema sin contar sus hijos; a la derecha, el coste de todo el nivel. En el último nivel, las hojas cuestan T(1) = 1 cada una." captionHidden={false}>
      {({ width, compact }) => {
        const leftGutter = compact ? 44 : 56
        const rightGutter = compact ? 0 : 96
        const inner = width - leftGutter - rightGutter
        const rowHeight = 62
        const height = drawn * rowHeight + 8
        const columns = (level: number) => children ** level
        const x = (level: number, index: number) => leftGutter + ((index + 0.5) * inner) / columns(level)
        const y = (level: number) => 24 + level * rowHeight
        // «…» sustituye al último hijo cuando hay más de 3; sus descendientes no se dibujan.
        const ellipsisAt = (level: number, index: number) => a > MAX_DRAWN && level > 0 && index % children === children - 1
        const underEllipsis = (level: number, index: number): boolean => {
          if (level === 0) return false
          const parent = Math.floor(index / children)
          return ellipsisAt(level - 1, parent) || underEllipsis(level - 1, parent)
        }
        const costOf = (level: number) => (level < tree.levels.length ? tree.levels[level].nodeCost : 1)
        const levelCostOf = (level: number) => (level < tree.levels.length ? tree.levels[level].levelCost : tree.leaves.cost)
        const radius = Math.min(18, Math.max(11, inner / columns(drawn - 1) / 2 - 2))
        return (
          <svg width={width} height={height} role="img" aria-label={label} className="block max-w-full">
            <title>{label}</title>
            {Array.from({ length: drawn }, (_, level) => (
              <g key={level}>
                <text x={0} y={y(level) + 4} fontSize="12" className="fill-muted-foreground">
                  {level === tree.depth ? "hojas" : `nivel ${level}`}
                </text>
                {!compact && (
                  <text x={width} y={y(level) + 4} textAnchor="end" fontSize="12" className="fill-foreground tabular-nums">
                    {formatNumber(levelCostOf(level), 4)}
                  </text>
                )}
                {Array.from({ length: columns(level) }, (_, index) => {
                  if (underEllipsis(level, index)) return null
                  const ellipsis = ellipsisAt(level, index)
                  if (level > 0) {
                    const parent = Math.floor(index / children)
                    return (
                      <g key={index}>
                        <line x1={x(level - 1, parent)} y1={y(level - 1) + radius} x2={x(level, index)} y2={y(level) - radius} strokeWidth="1.5" className="stroke-muted-foreground" />
                        {ellipsis ? (
                          <text x={x(level, index)} y={y(level) + 4} textAnchor="middle" fontSize="12" className="fill-muted-foreground">
                            …
                          </text>
                        ) : (
                          <Node cx={x(level, index)} cy={y(level)} r={radius} text={formatNumber(costOf(level), 3)} leaf={level === tree.depth} />
                        )}
                      </g>
                    )
                  }
                  return <Node key={index} cx={x(level, index)} cy={y(level)} r={radius} text={formatNumber(costOf(level), 3)} leaf={level === tree.depth} />
                })}
              </g>
            ))}
          </svg>
        )
      }}
    </ToolFigure>
  )
}

function Node({ cx, cy, r, text, leaf }: { cx: number; cy: number; r: number; text: string; leaf: boolean }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} strokeWidth="1.5" className={leaf ? "fill-emerald-500/20 stroke-emerald-600" : "fill-card stroke-foreground/70"} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize="12" fontWeight="600" className="fill-foreground tabular-nums">
        {text}
      </text>
    </g>
  )
}
