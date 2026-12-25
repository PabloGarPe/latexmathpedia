"use client"

import { ToolFigure } from "@/components/tools/tool-figure"

// La división con resto en ℤ[√n], n = −1 o −2, vista en el plano: los elementos del anillo son una red, el cociente
// exacto cae entre ellos y se toma el más cercano. N(resto) = N(divisor)·distancia², así que hace falta quedar a
// menos de 1: dentro de la circunferencia.
export function LatticeDivisionFigure({ exact, chosen, n, caption, label }: { exact: [number, number]; chosen: [number, number]; n: number; caption: React.ReactNode; label: string }) {
  const step = Math.sqrt(-n)
  return (
    <ToolFigure caption={caption}>
      {({ width }) => {
        const height = Math.min(300, Math.max(230, width * 0.6))
        const unit = height / 3
        const x = (r: number) => width / 2 + (r - chosen[0]) * unit
        const y = (s: number) => height / 2 - (s - chosen[1]) * step * unit
        const columns = Math.floor(width / 2 / unit)
        const rows = Math.floor(height / 2 / (unit * step))
        const range = (k: number) => Array.from({ length: 2 * k + 1 }, (_, i) => i - k)
        const above = exact[1] >= chosen[1]
        return (
          <svg width={width} height={height} role="img" aria-label={label}>
            {range(columns).map((i) => (
              <line key={`c${i}`} x1={x(chosen[0] + i)} x2={x(chosen[0] + i)} y1={0} y2={height} className="stroke-border" />
            ))}
            {range(rows).map((i) => (
              <line key={`r${i}`} x1={0} x2={width} y1={y(chosen[1] + i)} y2={y(chosen[1] + i)} className="stroke-border" />
            ))}
            <circle cx={x(chosen[0])} cy={y(chosen[1])} r={unit} fill="none" strokeDasharray="4 4" className="stroke-muted-foreground" />
            <line x1={x(chosen[0])} y1={y(chosen[1])} x2={x(exact[0])} y2={y(exact[1])} strokeWidth={2.5} className="stroke-orange-600 dark:stroke-orange-400" />
            {range(columns).flatMap((i) => range(rows).map((j) => <circle key={`${i},${j}`} cx={x(chosen[0] + i)} cy={y(chosen[1] + j)} r={i === 0 && j === 0 ? 6 : 3.5} className="fill-sky-600 dark:fill-sky-400" />))}
            <circle cx={x(exact[0])} cy={y(exact[1])} r={5} className="fill-orange-600 stroke-card dark:fill-orange-400" />
            <text x={x(chosen[0]) - 9} y={y(chosen[1]) + (above ? 18 : -10)} textAnchor="end" className="fill-sky-700 text-[12px] font-medium dark:fill-sky-300">
              cociente
            </text>
            <text x={x(exact[0]) + 9} y={y(exact[1]) + (above ? -9 : 17)} className="fill-orange-700 text-[12px] font-medium dark:fill-orange-300">
              β/α exacto
            </text>
          </svg>
        )
      }}
    </ToolFigure>
  )
}
