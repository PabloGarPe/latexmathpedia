"use client"

import { DataTable } from "@/components/tools/data-table"
import { DirectionField } from "@/components/tools/direction-field"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { formatNumber, texNumber } from "@/lib/tools/format"
import type { CompiledField } from "@/lib/tools/numeric/expression"
import { amplification, MULTISTEP_METHODS, multistepMethod, realStabilityLimit, solveMultistep, stabilityRegion, stepsNeeded } from "@/lib/tools/numeric/multistep"
import { solveOde } from "@/lib/tools/numeric/ode"

const REFERENCE_STEPS = 20000
const TABLE_ROWS = 101

export function MultistepResults({ id, field, exact, x0, y0, xEnd, n }: { id: string; field: CompiledField; exact: ((x: number) => number) | null; x0: number; y0: number; xEnd: number; n: number }) {
  const item = multistepMethod(id)!
  const chosen = solveMultistep(item.method, field, x0, y0, xEnd, n)
  const exactFits = exact != null && Math.abs(exact(x0) - y0) <= 1e-6 * Math.max(1, Math.abs(y0))
  const reference = exactFits ? exact(xEnd) : (solveOde("rk4", field.value, x0, y0, xEnd, REFERENCE_STEPS).end ?? NaN)
  const rk4 = solveOde("rk4", field.value, x0, y0, xEnd, n)
  const errorOf = (end: number | null) => (end == null || !Number.isFinite(reference) ? null : Math.abs(end - reference))
  const starting = stepsNeeded(item.method) - 1

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`y'=${field.tex},\\qquad y(${texNumber(x0)})=${texNumber(y0)}`} />}
        label={`y(${formatNumber(xEnd)}) con ${item.label} y ${n} pasos`}
        value={chosen.end == null ? "La solución se escapa" : formatNumber(chosen.end, 10)}
        detail={errorOf(chosen.end) == null ? undefined : `Error ≈ ${formatNumber(errorOf(chosen.end)!, 3)}`}
      />
      {chosen.problem && <p role="alert" className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">{chosen.problem}</p>}
      {starting > 0 && <p className="text-xs text-muted-foreground">Los {starting === 1 ? "primer valor" : `${starting} primeros valores`} tras y₀ se calculan con Runge-Kutta 4.</p>}
      <DirectionField
        field={field.value}
        label="Campo de direcciones con la solución multipaso y RK4"
        curves={[
          { label: item.label, points: chosen.points, markers: true, className: "stroke-primary" },
          { label: "RK4", points: rk4.points, dash: "6 4", className: "stroke-foreground/70" },
        ]}
      />
      <DataTable
        caption={`Todos los métodos con n y 2n pasos: error en x = ${formatNumber(xEnd)} y orden observado`}
        columns={["Método", `n = ${n}`, `n = ${2 * n}`, "Orden"]}
        rows={MULTISTEP_METHODS.map((other) => {
          const [coarse, fine] = [n, 2 * n].map((steps) => errorOf(solveMultistep(other.method, field, x0, y0, xEnd, steps).end))
          return {
            key: other.id,
            highlighted: other.id === id,
            cells: [
              other.label,
              coarse == null ? "—" : formatNumber(coarse, 3),
              fine == null ? "—" : formatNumber(fine, 3),
              coarse != null && fine != null && fine > 1e-13 && coarse > 1e-13 ? formatNumber(Math.log2(coarse / fine), 3) : "—",
            ],
          }
        })}
      />
      <DataTable
        caption={`Iteraciones con ${item.label}`}
        columns={["n", "xₙ", "yₙ", "f(xₙ, yₙ)"]}
        rows={chosen.points.slice(0, TABLE_ROWS).map((point, i) => ({ key: i, cells: [i, formatNumber(point.x), formatNumber(point.y, 8), formatNumber(field.value(point.x, point.y))] }))}
      />
      <Steps>
        <MathBlock tex={`h=${texNumber(chosen.h)},\\qquad f_n=f(x_n,y_n)`} />
        <MathBlock tex={item.tex} />
      </Steps>
    </>
  )
}

const WINDOWS: Record<string, { x: [number, number]; y: [number, number] }> = {
  am1: { x: [-2, 4], y: [-3, 3] },
  am2: { x: [-5, 3], y: [-4, 4] },
  am3: { x: [-7, 2], y: [-4.5, 4.5] },
  am4: { x: [-5, 2], y: [-4, 4] },
}
const DEFAULT_WINDOW: { x: [number, number]; y: [number, number] } = { x: [-4, 2], y: [-3.2, 3.2] }

export function StabilityResults({ id, label, lambda, h }: { id: string; label: string; lambda: number | null; h: number | null }) {
  const window = WINDOWS[id] ?? DEFAULT_WINDOW
  const limit = realStabilityLimit(id)
  const z = lambda != null && h != null ? lambda * h : null
  const factor = z == null ? null : amplification(id, { re: z, im: 0 })
  const stable = factor != null && factor <= 1 + 1e-9

  return (
    <>
      <ResultCard
        label={`Intervalo de estabilidad real de ${label}`}
        value={limit == null ? "(−∞, 0)" : `(${formatNumber(limit, 5)}, 0)`}
        detail={limit == null ? "A-estable en el eje real: cualquier paso h vale para λ < 0." : lambda != null && lambda < 0 ? `Con λ = ${formatNumber(lambda)} hace falta h < ${formatNumber(limit / lambda, 4)}` : undefined}
      />
      {z != null && factor != null && (
        <StatGrid>
          <Stat label="z = hλ" value={formatNumber(z)} />
          <Stat label="Factor de amplificación" value={formatNumber(factor, 5)} />
          <Stat label="¿El error se amortigua?" value={stable ? "Sí" : "No: la solución explota"} />
        </StatGrid>
      )}
      <PlotChart
        square
        height={340}
        label={`Región de estabilidad absoluta de ${label} en el plano z = hλ (zona sombreada)`}
        window={window}
        rects={stabilityRegion(id, window)}
        series={z != null ? [{ label: "z = hλ", className: "fill-foreground", dots: true, points: [{ x: z, y: 0 }] }] : []}
      />
      <Steps title="Cómo se obtiene la región">
        <p>Se aplica el método a y′ = λy y queda una recurrencia en la que solo aparece z = hλ. La región son los z para los que todas sus soluciones quedan acotadas.</p>
        {id === "euler" && <MathBlock tex="|1+z|\le 1" />}
        {id === "heun" && <MathBlock tex="\left|1+z+\tfrac{z^2}{2}\right|\le 1" />}
        {id === "rk4" && <MathBlock tex="\left|1+z+\tfrac{z^2}{2}+\tfrac{z^3}{6}+\tfrac{z^4}{24}\right|\le 1" />}
        {multistepMethod(id) && (
          <>
            <MathBlock tex={multistepMethod(id)!.tex} />
            <p>En un método multipaso se exige que todas las raíces ξ del polinomio característico cumplan |ξ| ≤ 1.</p>
          </>
        )}
      </Steps>
    </>
  )
}
