import { tickCount, ToolFigure } from "@/components/tools/tool-figure"
import { niceTicks } from "@/lib/tools/stats/discrete-form"

// Gráfico de una distribución en SVG propio (sin librería: unos pocos elementos y nada de JS extra).
// Discreta: barras, con las del cálculo en el color de la marca. Continua: curva con la zona calculada
// rellena. Se dibuja al ancho real del contenedor (`ToolFigure`), con el texto a 12 px.

const M = { left: 12, right: 12, top: 12, bottom: 30 }

// Medidas del gráfico para un ancho dado: más bajo y con menos marcas por debajo de 400 px.
type Geometry = { W: number; H: number; INNER_W: number; INNER_H: number; compact: boolean }
const geometry = (W: number, compact: boolean): Geometry => {
  const H = compact ? 180 : 220
  return { W, H, INNER_W: W - M.left - M.right, INNER_H: H - M.top - M.bottom, compact }
}

export type ShadeRange = [number, number]
export type DiscreteBars = {
  kind: "discrete"
  bars: { x: number; y: number; active: boolean }[]
  // Línea superpuesta con un valor por barra (la densidad normal que aproxima a la binomial).
  line?: number[]
}
export type ContinuousCurve = {
  kind: "continuous"
  curve: { x: number; y: number }[]
  // Zona rellena [desde, hasta] (admite ±Infinity), o varias (las dos colas de un contraste bilateral).
  shade?: ShadeRange | ShadeRange[]
  // Marca vertical (media, cuantil…).
  marker?: number
}

const format = (value: number) => String(Number(value.toPrecision(6))).replace(".", ",")

export function DistributionChart({ data, label, className }: { data: DiscreteBars | ContinuousCurve; label: string; className?: string }) {
  return (
    <ToolFigure caption={label} captionHidden className={className}>
      {({ width, compact }) => {
        const g = geometry(width, compact)
        return (
          <svg width={g.W} height={g.H} role="img" aria-label={label} className="block max-w-full">
            <title>{label}</title>
            {data.kind === "discrete" ? <Bars g={g} bars={data.bars} line={data.line} /> : <Curve g={g} {...data} />}
          </svg>
        )
      }}
    </ToolFigure>
  )
}

function Axis({ g, ticks, x }: { g: Geometry; ticks: number[]; x: (value: number) => number }) {
  const { W, H, INNER_H } = g
  return (
    <g>
      <line x1={M.left} x2={W - M.right} y1={M.top + INNER_H} y2={M.top + INNER_H} className="stroke-border" />
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={x(tick)} x2={x(tick)} y1={M.top + INNER_H} y2={M.top + INNER_H + 4} className="stroke-muted-foreground/60" />
          <text x={x(tick)} y={H - 8} textAnchor="middle" className="fill-muted-foreground" fontSize="12">
            {format(tick)}
          </text>
        </g>
      ))}
    </g>
  )
}

function Bars({ g, bars, line }: { g: Geometry; bars: DiscreteBars["bars"]; line?: number[] }) {
  if (bars.length === 0) return null
  const { INNER_W, INNER_H } = g
  const maxY = Math.max(...bars.map((bar) => bar.y), ...(line ?? []), 1e-12)
  const band = INNER_W / bars.length
  const gap = band > 6 ? 1.5 : 0
  const x = (value: number) => M.left + (bars.findIndex((bar) => bar.x === value) + 0.5) * band
  // Una etiqueta cada pocas barras para que no se pisen.
  const every = Math.max(1, Math.ceil(bars.length / tickCount(10, g.compact)))
  const ticks = bars.filter((_, index) => index % every === 0).map((bar) => bar.x)
  return (
    <>
      {bars.map((bar, index) => {
        const height = (bar.y / maxY) * INNER_H
        return (
          <rect
            key={bar.x}
            x={M.left + index * band + gap / 2}
            y={M.top + INNER_H - height}
            width={Math.max(band - gap, 0.5)}
            height={Math.max(height, bar.y > 0 ? 0.5 : 0)}
            className={bar.active ? "fill-primary" : "fill-muted-foreground/30"}
          />
        )
      })}
      {line && (
        <polyline
          points={line.map((value, index) => `${(M.left + (index + 0.5) * band).toFixed(1)},${(M.top + INNER_H - (value / maxY) * INNER_H).toFixed(1)}`).join(" ")}
          fill="none"
          strokeWidth="2"
          className="stroke-foreground/70"
        />
      )}
      <Axis g={g} ticks={ticks} x={x} />
    </>
  )
}

function Curve({ g, curve, shade, marker }: Omit<ContinuousCurve, "kind"> & { g: Geometry }) {
  if (curve.length < 2) return null
  const { INNER_W, INNER_H } = g
  const minX = curve[0].x
  const maxX = curve[curve.length - 1].x
  const maxY = Math.max(...curve.map((point) => point.y), 1e-12)
  const x = (value: number) => M.left + ((value - minX) / (maxX - minX)) * INNER_W
  const y = (value: number) => M.top + INNER_H - (value / maxY) * INNER_H * 0.95
  const line = curve.map((point, index) => `${index === 0 ? "M" : "L"}${x(point.x).toFixed(1)},${y(point.y).toFixed(1)}`).join(" ")

  const ranges: ShadeRange[] = !shade ? [] : typeof shade[0] === "number" ? [shade as ShadeRange] : (shade as ShadeRange[])
  const base = M.top + INNER_H
  const at = (value: number) => curve.reduce((best, point) => (Math.abs(point.x - value) < Math.abs(best.x - value) ? point : best)).y
  const areas = ranges.flatMap(([start, end]) => {
    const from = Math.max(start, minX)
    const to = Math.min(end, maxX)
    if (!(to > from)) return []
    const inside = curve.filter((point) => point.x > from && point.x < to)
    const points = [{ x: from, y: at(from) }, ...inside, { x: to, y: at(to) }]
    return [`M${x(from).toFixed(1)},${base} ${points.map((point) => `L${x(point.x).toFixed(1)},${y(point.y).toFixed(1)}`).join(" ")} L${x(to).toFixed(1)},${base} Z`]
  })
  const ticks = niceTicks(minX, maxX, tickCount(7, g.compact))
  return (
    <>
      {areas.map((area, index) => (
        <path key={index} d={area} className="fill-primary/35" />
      ))}
      <path d={line} fill="none" strokeWidth="2" className="stroke-foreground/70" />
      {marker != null && marker >= minX && marker <= maxX && (
        <line x1={x(marker)} x2={x(marker)} y1={M.top} y2={M.top + INNER_H} strokeDasharray="4 3" className="stroke-primary" />
      )}
      <Axis g={g} ticks={ticks} x={x} />
    </>
  )
}
