"use client"

import { ToolFigure } from "@/components/tools/tool-figure"
import { layoutTree } from "@/lib/tools/structures/tree-layout"
import type { Term } from "@/lib/tools/lambda/lambda"
import { cn } from "@/lib/utils"

type Shape = { left: Shape | null; right: Shape | null; label: string; kind: "abs" | "app" | "bound" | "free" }

// El árbol sintáctico: λx con su cuerpo debajo, «@» para la aplicación (función a la izquierda, argumento a la
// derecha) y las variables en verde si están ligadas y en ámbar si son libres.
function toShape(term: Term, scope: string[]): Shape {
  if (term.t === "var") return { left: null, right: null, label: term.name, kind: scope.includes(term.name) ? "bound" : "free" }
  if (term.t === "abs") return { left: null, right: toShape(term.body, [...scope, term.param]), label: `λ${term.param}`, kind: "abs" }
  return { left: toShape(term.fn, scope), right: toShape(term.arg, scope), label: "@", kind: "app" }
}

const LOOK: Record<Shape["kind"], { fill: string; stroke: string }> = {
  abs: { fill: "fill-sky-100 dark:fill-sky-900", stroke: "stroke-sky-600" },
  app: { fill: "fill-card", stroke: "stroke-foreground/70" },
  bound: { fill: "fill-emerald-100 dark:fill-emerald-900", stroke: "stroke-emerald-600" },
  free: { fill: "fill-amber-100 dark:fill-amber-900", stroke: "stroke-amber-600" },
}

const RADIUS = 17
const LEVEL = 58
export const MAX_TREE_TERM = 70

export function LambdaTree({ term, label }: { term: Term; label: string }) {
  const { nodes, width: count, depth } = layoutTree(toShape(term, []))
  return (
    <ToolFigure caption="Árbol sintáctico: λx (azul), aplicaciones @ (gris), variables ligadas (verde) y libres (ámbar)." captionHidden={false}>
      {({ width, compact }) => {
        const gap = compact ? 38 : 44
        const svgWidth = Math.max(width, count * gap + 24)
        const offset = (svgWidth - count * gap) / 2 + gap / 2
        const height = depth * LEVEL + 14
        const X = (x: number) => offset + x * gap
        const Y = (d: number) => RADIUS + 6 + d * LEVEL
        return (
          <div className="overflow-x-auto">
            <svg width={svgWidth} height={height} role="img" aria-label={label} className="block">
              <title>{label}</title>
              {nodes.map((placed, i) =>
                placed.parent !== null ? <line key={`e${i}`} x1={X(nodes[placed.parent].x)} y1={Y(nodes[placed.parent].depth)} x2={X(placed.x)} y2={Y(placed.depth)} strokeWidth="1.5" className="stroke-muted-foreground" /> : null,
              )}
              {nodes.map((placed, i) => (
                <g key={`n${i}`}>
                  <circle cx={X(placed.x)} cy={Y(placed.depth)} r={RADIUS} strokeWidth="1.5" className={cn(LOOK[placed.node.kind].fill, LOOK[placed.node.kind].stroke)} />
                  <text x={X(placed.x)} y={Y(placed.depth) + 4} textAnchor="middle" fontSize="12" fontWeight="600" className="fill-foreground">
                    {placed.node.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )
      }}
    </ToolFigure>
  )
}
