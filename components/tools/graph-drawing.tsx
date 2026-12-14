"use client"

import { useId, useMemo } from "react"
import { ToolFigure } from "@/components/tools/tool-figure"
import { layoutDiagram, type DiagramEdge, type DiagramNode, type LayoutKind } from "@/lib/tools/graphs/layout"
import { cn } from "@/lib/utils"

// Dibujo de diagramas de nodos y flechas en SVG propio, sin librería de gráficos: autómatas (estado inicial con
// flecha, finales con doble círculo), grafos (con o sin dirección) y árboles. El texto mide 12 px a cualquier ancho.
// Lo comparten todas las herramientas de autómatas y de grafos: la disposición y el trazado están en
// `lib/tools/graphs/layout.ts` (con tests).

// Con más nodos el dibujo no se lee: se avisa en vez de pintarlo.
export const MAX_DRAWN_NODES = 40

// Rellenos para colorear (los colores de un coloreado de grafos); se repiten si hay más.
const FILLS = [
  "fill-sky-200 dark:fill-sky-800",
  "fill-amber-200 dark:fill-amber-800",
  "fill-emerald-200 dark:fill-emerald-800",
  "fill-rose-200 dark:fill-rose-800",
  "fill-violet-200 dark:fill-violet-800",
  "fill-lime-200 dark:fill-lime-800",
  "fill-cyan-200 dark:fill-cyan-800",
  "fill-orange-200 dark:fill-orange-800",
]

export function GraphDrawing({
  nodes,
  edges,
  directed = true,
  layout = "layers",
  caption,
  label,
  labelSeparator,
  startId,
  className,
}: {
  nodes: DiagramNode[]
  edges: DiagramEdge[]
  directed?: boolean
  layout?: LayoutKind
  // Pie de la figura: qué se ve.
  caption?: React.ReactNode
  // Texto para lectores de pantalla.
  label: string
  // Entre las etiquetas de varias aristas que unen los mismos nodos (por omisión, «, »).
  labelSeparator?: string
  // Nodo desde el que se reparten las capas (por omisión, el primero).
  startId?: string
  className?: string
}) {
  if (nodes.length > MAX_DRAWN_NODES) {
    return (
      <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
        Son {nodes.length} nodos: demasiados para dibujarlos con claridad (máximo {MAX_DRAWN_NODES}). El resto del resultado sí se calcula.
      </p>
    )
  }
  return (
    <ToolFigure caption={caption} captionHidden={false} className={className}>
      {({ width }) => <DiagramSvg nodes={nodes} edges={edges} directed={directed} layout={layout} width={width} label={label} labelSeparator={labelSeparator} startId={startId} />}
    </ToolFigure>
  )
}

function DiagramSvg({
  nodes,
  edges,
  directed,
  layout,
  width,
  label,
  labelSeparator,
  startId,
}: {
  nodes: DiagramNode[]
  edges: DiagramEdge[]
  directed: boolean
  layout: LayoutKind
  width: number
  label: string
  labelSeparator?: string
  startId?: string
}) {
  const uid = useId().replace(/:/g, "")
  const placed = useMemo(() => layoutDiagram({ nodes, edges, directed, kind: layout, width, labelSeparator, startId }), [nodes, edges, directed, layout, width, labelSeparator, startId])
  const arrow = `arrow-${uid}`
  const arrowOn = `arrow-on-${uid}`

  return (
    <div className="overflow-x-auto">
      <svg width={placed.width} height={placed.height} role="img" aria-label={label} className="block max-w-none">
        <title>{label}</title>
        <defs>
          <marker id={arrow} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M0 1 L10 5 L0 9 z" className="fill-foreground/80" />
          </marker>
          <marker id={arrowOn} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M0 1 L10 5 L0 9 z" className="fill-sky-600 dark:fill-sky-400" />
          </marker>
        </defs>
        {placed.startArrow && <line {...placed.startArrow} strokeWidth="1.5" className="stroke-foreground/80" markerEnd={`url(#${arrow})`} />}
        {placed.edges.map((edge) => (
          <path
            key={edge.key}
            d={edge.d}
            fill="none"
            strokeWidth={edge.highlighted ? 2.5 : 1.5}
            className={edge.highlighted ? "stroke-sky-600 dark:stroke-sky-400" : "stroke-foreground/70"}
            markerEnd={directed ? `url(#${edge.highlighted ? arrowOn : arrow})` : undefined}
          />
        ))}
        {placed.edges.map(
          (edge) =>
            edge.label && (
              <text
                key={`label-${edge.key}`}
                x={edge.labelX}
                y={edge.labelY + 4}
                textAnchor="middle"
                fontSize="12"
                strokeWidth="4"
                strokeLinejoin="round"
                paintOrder="stroke"
                className={cn("stroke-card", edge.highlighted ? "fill-sky-700 font-medium dark:fill-sky-300" : "fill-foreground")}
              >
                {edge.label}
              </text>
            ),
        )}
        {placed.nodes.map((node) => (
          <g key={node.id}>
            <circle
              cx={node.x}
              cy={node.y}
              r={node.r}
              strokeWidth={node.highlighted ? 2.5 : 1.5}
              className={cn(node.color != null ? FILLS[node.color % FILLS.length] : node.highlighted ? "fill-sky-50 dark:fill-sky-950" : "fill-card", node.highlighted ? "stroke-sky-600 dark:stroke-sky-400" : "stroke-foreground")}
            />
            {node.final && <circle cx={node.x} cy={node.y} r={node.r - 4} fill="none" strokeWidth="1.5" className="stroke-foreground" />}
            <text x={node.x} y={node.y + 4} textAnchor="middle" fontSize="12" className="fill-foreground font-medium">
              {node.label ?? node.id}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}
