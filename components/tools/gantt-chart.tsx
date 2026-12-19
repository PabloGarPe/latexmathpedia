"use client"

import { ToolFigure } from "@/components/tools/tool-figure"
import type { Segment } from "@/lib/tools/os/scheduling"

// Colores por proceso; se repiten si hay más (las clases van enteras para que Tailwind las detecte).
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
const HEIGHT = 74
const BAR_TOP = 8
const BAR_HEIGHT = 36
const PAD = 6

// Diagrama de Gantt de un solo carril: un rectángulo por tramo, con el nombre dentro y los instantes de
// cambio debajo. Se dibuja al ancho real del contenedor; el rótulo o el instante que no cabe se omite.
export function GanttChart({ segments, names, caption, label }: { segments: Segment[]; names: string[]; caption?: React.ReactNode; label: string }) {
  return (
    <ToolFigure caption={caption} captionHidden={false}>
      {({ width }) => <GanttSvg segments={segments} names={names} width={width} label={label} />}
    </ToolFigure>
  )
}

function GanttSvg({ segments, names, width, label }: { segments: Segment[]; names: string[]; width: number; label: string }) {
  const total = segments.length ? segments[segments.length - 1].end : 0
  const inner = Math.max(120, width - 2 * PAD)
  const unit = total > 0 ? inner / total : 0
  const x = (time: number) => PAD + time * unit
  const boundaries = [0, ...segments.map((s) => s.end)]
  // Un instante se escribe si queda a más de 22 px del anterior escrito.
  let lastLabel = -Infinity
  return (
    <svg width={width} height={HEIGHT} role="img" aria-label={label} className="block">
      {segments.map((segment, i) => {
        const w = (segment.end - segment.start) * unit
        const index = segment.name == null ? -1 : names.indexOf(segment.name)
        return (
          <g key={i}>
            <rect
              x={x(segment.start)}
              y={BAR_TOP}
              width={w}
              height={BAR_HEIGHT}
              className={index < 0 ? "fill-muted" : FILLS[index % FILLS.length]}
              stroke="currentColor"
              strokeOpacity={0.35}
            />
            {w >= 18 && (
              <text x={x(segment.start) + w / 2} y={BAR_TOP + BAR_HEIGHT / 2 + 4} textAnchor="middle" fontSize={12} className="fill-foreground font-medium">
                {segment.name ?? "—"}
              </text>
            )}
          </g>
        )
      })}
      {boundaries.map((time, i) => {
        const px = x(time)
        const show = i === 0 || px - lastLabel >= 22
        if (show) lastLabel = px
        return show ? (
          <text key={i} x={px} y={BAR_TOP + BAR_HEIGHT + 18} textAnchor={i === 0 ? "start" : i === boundaries.length - 1 ? "end" : "middle"} fontSize={12} className="fill-muted-foreground tabular-nums">
            {time}
          </text>
        ) : null
      })}
    </svg>
  )
}
