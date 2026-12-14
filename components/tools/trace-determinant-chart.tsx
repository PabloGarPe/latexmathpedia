import { ToolFigure } from "@/components/tools/tool-figure"

// Diagrama traza-determinante: la parábola D = T²/4 separa nodos de focos, el eje D = 0 las sillas y el
// semieje T = 0, D > 0 son los centros. Se marca el punto (T, D) de la matriz.

const M = { left: 16, right: 16, top: 14, bottom: 26 }
const format = (value: number) => String(Number(value.toPrecision(3))).replace(".", ",")

export function TraceDeterminantChart({ trace, det, label }: { trace: number; det: number; label: string }) {
  // Que quepa el punto con holgura y la parábola se vea entera.
  const a = Math.max(3, 1.3 * Math.abs(trace), 1.3 * Math.sqrt(2 * Math.abs(det)))
  const low = -(a * a) / 4
  const high = (a * a) / 2
  return (
    <ToolFigure caption={label} captionHidden>
      {({ width: W, compact }) => {
        const H = compact ? 240 : 280
        const innerW = W - M.left - M.right
        const innerH = H - M.top - M.bottom
        const x = (value: number) => M.left + ((value + a) / (2 * a)) * innerW
        const y = (value: number) => M.top + (1 - (value - low) / (high - low)) * innerH
        const parabola = Array.from({ length: 81 }, (_, i) => {
          const t = -a + (2 * a * i) / 80
          return `${x(t).toFixed(1)},${y((t * t) / 4).toFixed(1)}`
        }).join(" ")
        const text = (tx: number, ty: number, content: string, anchor: "start" | "middle" | "end" = "middle") => (
          <text x={tx} y={ty} textAnchor={anchor} className="fill-muted-foreground" fontSize="12">
            {content}
          </text>
        )
        const px = x(trace)
        const py = y(det)
        return (
          <svg width={W} height={H} role="img" aria-label={label} className="block max-w-full">
            <title>{label}</title>
            <rect x={M.left} y={y(0)} width={innerW} height={M.top + innerH - y(0)} className="fill-muted/60" />
            <rect x={M.left} y={M.top} width={innerW} height={innerH} fill="none" className="stroke-border" />
            <line x1={M.left} x2={M.left + innerW} y1={y(0)} y2={y(0)} strokeWidth="1.5" className="stroke-muted-foreground" />
            <line x1={x(0)} x2={x(0)} y1={M.top} y2={M.top + innerH} strokeWidth="1.5" className="stroke-muted-foreground" />
            <line x1={x(0)} x2={x(0)} y1={M.top} y2={y(0)} strokeWidth="3" className="stroke-primary/50" />
            <polyline points={parabola} fill="none" strokeWidth="2" strokeDasharray="6 4" className="stroke-foreground/70" />
            {text(x(0), y(low) - 8, "Sillas")}
            {text(x(-a * 0.55), y(high * 0.75), compact ? "Focos est." : "Focos estables")}
            {text(x(a * 0.55), y(high * 0.75), compact ? "Focos inest." : "Focos inestables")}
            {text(x(-a * 0.97), y((a * a) / 4) + (compact ? 34 : 28), compact ? "Nodos est." : "Nodos estables", "start")}
            {text(x(a * 0.97), y((a * a) / 4) + (compact ? 34 : 28), compact ? "Nodos inest." : "Nodos inestables", "end")}
            {text(x(0) + 6, M.top + 14, "Centros", "start")}
            {text(M.left + innerW - 4, y(0) - 6, "T", "end")}
            {text(x(0) - 6, M.top + 14, "D", "end")}
            <circle cx={px} cy={py} r={6} strokeWidth="2" className="fill-primary stroke-background" />
            <text x={px + (trace > a * 0.5 ? -10 : 10)} y={py - 10} textAnchor={trace > a * 0.5 ? "end" : "start"} className="fill-foreground" fontSize="12" fontWeight="600">
              {`(${format(trace)}; ${format(det)})`}
            </text>
          </svg>
        )
      }}
    </ToolFigure>
  )
}
