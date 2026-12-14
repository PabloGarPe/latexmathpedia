import { useId } from "react"
import { tickCount, ToolFigure } from "@/components/tools/tool-figure"
import { toNumber } from "@/lib/tools/algebra/fraction"
import { clipLine, pointText, type GraphicalModel } from "@/lib/tools/optimization/graphical"
import type { LinearProgram } from "@/lib/tools/optimization/lp"
import { niceTicks } from "@/lib/tools/stats/discrete-form"

// Método gráfico en SVG propio: región factible, rectas de las restricciones, recta de nivel de la función
// objetivo (la del óptimo y una de referencia), flecha hacia donde mejora y vértices con sus coordenadas.

const M = { left: 44, right: 16, top: 16, bottom: 34 }
const format = (value: number) => String(Number(value.toPrecision(4))).replace(".", ",")

export function LpChart({ model, program, label }: { model: GraphicalModel; program: LinearProgram; label: string }) {
  const clipId = useId()
  const [c1, c2] = program.c.map(toNumber)
  const { xMax, yMax } = model.view

  return (
    <ToolFigure caption={label} captionHidden>
      {({ width: W, compact }) => {
        const H = compact ? 300 : 380
        const innerW = W - M.left - M.right
        const innerH = H - M.top - M.bottom
        const sx = innerW / xMax
        const sy = innerH / yMax
        const X = (value: number) => M.left + value * sx
        const Y = (value: number) => M.top + innerH - value * sy
        const xTicks = niceTicks(0, xMax, tickCount(6, compact))
        const yTicks = niceTicks(0, yMax, tickCount(6, compact))

        const polygon = model.polygon.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ")

        // Rectas de las restricciones, con su etiqueta en el extremo más alto.
        const lines = program.constraints.flatMap((constraint, index) => {
          const ends = clipLine(toNumber(constraint.a[0]), toNumber(constraint.a[1]), toNumber(constraint.b), xMax, yMax)
          return ends ? [{ index, ends }] : []
        })

        // Rectas de nivel: la del óptimo (o del mejor vértice) y la del peor vértice, para ver el barrido.
        const values = model.vertices.map((vertex) => toNumber(vertex.value))
        const better = (a: number, b: number) => (program.sense === "max" ? a > b : a < b)
        const best = model.objective !== null ? toNumber(model.objective) : values.reduce((acc, value) => (better(value, acc) ? value : acc), values[0] ?? 0)
        const worst = values.reduce((acc, value) => (better(acc, value) ? value : acc), values[0] ?? 0)
        const levelLine = (level: number) => clipLine(c1, c2, level, xMax, yMax)
        const bestLine = values.length > 0 && (c1 !== 0 || c2 !== 0) ? levelLine(best) : null
        const worstLine = values.length > 0 && Math.abs(worst - best) > 1e-9 && (c1 !== 0 || c2 !== 0) ? levelLine(worst) : null

        // Flecha perpendicular a la recta de nivel (en pantalla), hacia donde mejora la función.
        let arrow: { x1: number; y1: number; x2: number; y2: number; head: string } | null = null
        if (bestLine) {
          const mid = [(bestLine[0][0] + bestLine[1][0]) / 2, (bestLine[0][1] + bestLine[1][1]) / 2]
          const along = [-c2 * sx, -c1 * sy]
          const normal = [-along[1], along[0]]
          const wanted = [c1 * sx, -c2 * sy]
          const direction = (normal[0] * wanted[0] + normal[1] * wanted[1] >= 0 ? 1 : -1) * (program.sense === "max" ? 1 : -1)
          const length = Math.hypot(normal[0], normal[1]) || 1
          const ux = (normal[0] / length) * direction
          const uy = (normal[1] / length) * direction
          const x1 = X(mid[0])
          const y1 = Y(mid[1])
          const x2 = x1 + ux * 38
          const y2 = y1 + uy * 38
          const head = [
            [x2, y2],
            [x2 - ux * 9 - uy * 5, y2 - uy * 9 + ux * 5],
            [x2 - ux * 9 + uy * 5, y2 - uy * 9 - ux * 5],
          ]
            .map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`)
            .join(" ")
          arrow = { x1, y1, x2, y2, head }
        }

        const optimumSegment = model.optimum.length === 2 ? model.optimum : null
        return (
          <svg width={W} height={H} role="img" aria-label={label} className="block max-w-full">
            <title>{label}</title>
            <clipPath id={clipId}>
              <rect x={M.left} y={M.top} width={innerW} height={innerH} />
            </clipPath>
            {yTicks.map((tick) => (
              <g key={`y${tick}`}>
                <line x1={M.left} x2={W - M.right} y1={Y(tick)} y2={Y(tick)} className="stroke-border/60" />
                <text x={M.left - 5} y={Y(tick) + 4} textAnchor="end" className="fill-muted-foreground" fontSize="12">
                  {format(tick)}
                </text>
              </g>
            ))}
            {xTicks.map((tick) => (
              <g key={`x${tick}`}>
                <line x1={X(tick)} x2={X(tick)} y1={M.top} y2={M.top + innerH} className="stroke-border/40" />
                <text x={X(tick)} y={H - 16} textAnchor="middle" className="fill-muted-foreground" fontSize="12">
                  {format(tick)}
                </text>
              </g>
            ))}
            <line x1={M.left} x2={W - M.right} y1={Y(0)} y2={Y(0)} strokeWidth="1.5" className="stroke-muted-foreground" />
            <line x1={X(0)} x2={X(0)} y1={M.top} y2={M.top + innerH} strokeWidth="1.5" className="stroke-muted-foreground" />
            <text x={W - M.right} y={H - 2} textAnchor="end" className="fill-muted-foreground" fontSize="12">
              x₁
            </text>
            <text x={M.left + 6} y={M.top + 10} className="fill-muted-foreground" fontSize="12">
              x₂
            </text>

            <g clipPath={`url(#${clipId})`}>
              {model.polygon.length >= 3 && <polygon points={polygon} className="fill-primary/20 stroke-primary" strokeWidth="1.5" />}
              {lines.map(({ index, ends }) => (
                <line key={index} x1={X(ends[0][0])} y1={Y(ends[0][1])} x2={X(ends[1][0])} y2={Y(ends[1][1])} strokeWidth="1.5" className="stroke-foreground/60" />
              ))}
              {worstLine && <line x1={X(worstLine[0][0])} y1={Y(worstLine[0][1])} x2={X(worstLine[1][0])} y2={Y(worstLine[1][1])} strokeWidth="1.5" strokeDasharray="3 4" className="stroke-orange-500/60" />}
              {bestLine && <line x1={X(bestLine[0][0])} y1={Y(bestLine[0][1])} x2={X(bestLine[1][0])} y2={Y(bestLine[1][1])} strokeWidth="2.5" strokeDasharray="7 4" className="stroke-orange-500" />}
              {optimumSegment && (
                <line x1={X(toNumber(optimumSegment[0].x))} y1={Y(toNumber(optimumSegment[0].y))} x2={X(toNumber(optimumSegment[1].x))} y2={Y(toNumber(optimumSegment[1].y))} strokeWidth="5" strokeLinecap="round" className="stroke-orange-500" />
              )}
              {arrow && (
                <g className="stroke-orange-600 fill-orange-600">
                  <line x1={arrow.x1} y1={arrow.y1} x2={arrow.x2} y2={arrow.y2} strokeWidth="2" />
                  <polygon points={arrow.head} stroke="none" />
                </g>
              )}
            </g>

            {lines.map(({ index, ends }) => {
              // Etiqueta en el extremo derecho si la recta es más bien plana y en el más alto si es empinada.
              const [a, b] = [ends[0], ends[1]].map(([px, py]) => [X(px), Y(py)])
              const flat = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1])
              const end = flat ? (a[0] >= b[0] ? a : b) : a[1] <= b[1] ? a : b
              const x = flat ? Math.min(end[0] - 20, W - M.right - 22) : Math.min(Math.max(end[0] + 6, M.left + 4), W - M.right - 24)
              const y = flat ? Math.max(end[1] - 6, M.top + 12) : Math.max(end[1] + 14, M.top + 12)
              return (
                <text key={index} x={x} y={y} className="fill-foreground" fontSize="12" fontWeight="600" paintOrder="stroke" stroke="var(--card)" strokeWidth="3">
                  R{index + 1}
                </text>
              )
            })}

            {model.vertices.map((vertex, i) => {
              const isBest = model.optimum.some((o) => o.x.n === vertex.x.n && o.x.d === vertex.x.d && o.y.n === vertex.y.n && o.y.d === vertex.y.d)
              const x = X(toNumber(vertex.x))
              const y = Y(toNumber(vertex.y))
              const right = x < W - M.right - 70
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r={isBest ? 6 : 4} strokeWidth="1.5" className={isBest ? "fill-orange-500 stroke-background" : "fill-primary stroke-background"} />
                  <text x={right ? x + 8 : x - 8} y={y - 8} textAnchor={right ? "start" : "end"} fontSize="12" className="fill-foreground" paintOrder="stroke" stroke="var(--card)" strokeWidth="3">
                    {pointText(vertex)}
                  </text>
                </g>
              )
            })}
          </svg>
        )
      }}
    </ToolFigure>
  )
}
