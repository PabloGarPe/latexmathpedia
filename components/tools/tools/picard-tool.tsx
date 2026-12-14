"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { DirectionField, type Curve } from "@/components/tools/direction-field"
import { NumberField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { compileField, type CompiledField } from "@/lib/tools/numeric/expression"
import { ascendingTex, distances, errorBound, exactIterates, grid, picardIterates, rectangleBounds, referenceSolution } from "@/lib/tools/ode/picard"
import { parseIntegerIn, parsePositive, parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "x^2 + y^2", x0: "0", y0: "0", a: "1", b: "1", k: "3" }
const MAX_K = 8

const SUB = "₀₁₂₃₄₅₆₇₈₉"
const phiName = (k: number) => `φ${SUB[k]}`
// Los iterantes, cada vez más intensos; el último, del todo.
const SHADES = ["stroke-primary/20", "stroke-primary/30", "stroke-primary/40", "stroke-primary/50", "stroke-primary/60", "stroke-primary/70", "stroke-primary/80", "stroke-primary/90"]

export function PicardTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const field = useMemo(() => compileField(values.f), [values.f])
  const x0 = parseReal(values.x0, "x₀")
  const y0 = parseReal(values.y0, "y₀")
  const a = parsePositive(values.a, "a")
  const b = parsePositive(values.b, "b")
  const k = parseIntegerIn(values.k, "El número de iterantes", 1, MAX_K)
  const ready = field.ok && x0.ok && y0.ok && a.ok && b.ok && k.ok

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="y′ = f(x, y)" value={values.f} onChange={(v) => setValue("f", v)} error={field.ok ? null : field.error} hint="Ej.: x^2 + y^2, y, 2x(1 + y), sin(x y)." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="x₀" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0.ok ? null : x0.error} />
            <NumberField label="y(x₀)" value={values.y0} onChange={(v) => setValue("y0", v)} error={y0.ok ? null : y0.error} />
          </div>
          <p className="text-sm text-muted-foreground">Rectángulo R = [x₀ − a, x₀ + a] × [y₀ − b, y₀ + b]</p>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
            <NumberField label="b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? null : b.error} />
          </div>
          <NumberField label={`Iterantes (k, hasta ${MAX_K})`} value={values.k} onChange={(v) => setValue("k", v)} error={k.ok ? null : k.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready ? <Results field={field.value} x0={x0.value} y0={y0.value} a={a.value} b={b.value} k={k.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ field, x0, y0, a, b, k }: { field: CompiledField; x0: number; y0: number; a: number; b: number; k: number }) {
  const bounds = useMemo(() => rectangleBounds(field, x0, y0, a, b), [field, x0, y0, a, b])
  const { M, L, h } = bounds
  const computed = useMemo(() => {
    const xs = grid(x0, x0 - a, x0 + a)
    const iterates = picardIterates(field.value, x0, y0, xs, k)
    const reference = referenceSolution(field.value, x0, y0, xs)
    return { xs, iterates, reference, table: distances(xs, iterates, reference, x0, h) }
  }, [field, x0, y0, a, k, h])
  const exact = useMemo(() => exactIterates(field.node, x0, y0, k), [field, x0, y0, k])

  const curves: Curve[] = [
    ...computed.iterates.map((values, i) => ({
      label: phiName(i),
      points: computed.xs.map((x, j) => ({ x, y: values[j] })),
      className: i === k ? "stroke-primary" : SHADES[Math.max(0, SHADES.length - (k - i) * 2)],
    })),
    { label: "Solución (RK4)", points: computed.xs.map((x, j) => ({ x, y: computed.reference[j] })), className: "stroke-emerald-600", dash: "6 4" },
  ]

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`y'=${field.tex},\\qquad y(${texNumber(x0)})=${texNumber(y0)}`} />}
        label="Intervalo de existencia y unicidad (Picard-Lipschitz local)"
        value={`[${formatNumber(x0 - h)}, ${formatNumber(x0 + h)}]`}
        detail={`h = mín(a, b/M) = mín(${formatNumber(a)}, ${formatNumber(b)}/${formatNumber(M)}) = ${formatNumber(h)}`}
      />
      {!bounds.defined && (
        <p role="alert" className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
          f o ∂f/∂y no están definidas en todo el rectángulo R: el teorema no se aplica tal cual. Prueba con un rectángulo más pequeño.
        </p>
      )}
      <StatGrid>
        <Stat label="M = máx |f| en R" value={formatNumber(M)} />
        <Stat label="L ≈ máx |∂f/∂y| en R" value={formatNumber(L)} />
        <Stat label={`Cota de |${phiName(k)} − φ|`} value={formatNumber(errorBound(M, L, h, k), 4)} />
      </StatGrid>
      {exact && (
        <div className="rounded-xl border p-3">
          <h2 className="text-sm font-semibold">Iterantes exactos</h2>
          {exact.map((p, i) => (
            <MathBlock key={i} tex={`\\varphi_{${i}}(x)=${ascendingTex(p)}`} />
          ))}
          {exact.length <= k && <p className="text-xs text-muted-foreground">Los siguientes tienen un grado demasiado alto para escribirlos: se ven en el dibujo y la tabla.</p>}
        </div>
      )}
      <DirectionField
        field={field.value}
        curves={curves}
        window={{ x: [x0 - a, x0 + a], y: [y0 - 2 * b, y0 + 2 * b] }}
        label="Iterantes de Picard sobre la solución, con el rectángulo R y el intervalo de existencia"
        overlay={({ x, y }) => (
          <g className="stroke-muted-foreground" fill="none" strokeDasharray="4 4">
            <rect x={x(x0 - a)} y={y(y0 + b)} width={x(x0 + a) - x(x0 - a)} height={y(y0 - b) - y(y0 + b)} />
            <line x1={x(x0 - h)} x2={x(x0 - h)} y1={y(y0 + 2 * b)} y2={y(y0 - 2 * b)} className="stroke-amber-500" strokeDasharray="none" />
            <line x1={x(x0 + h)} x2={x(x0 + h)} y1={y(y0 + 2 * b)} y2={y(y0 - 2 * b)} className="stroke-amber-500" strokeDasharray="none" />
          </g>
        )}
      />
      <p className="-mt-2 text-xs text-muted-foreground">A trazos, el rectángulo R; en ámbar, los extremos del intervalo de existencia x₀ ± h.</p>
      <DataTable
        caption={`Distancias máximas en [x₀ − h, x₀ + h] (con la solución calculada por RK4) y la cota del teorema`}
        columns={["k", "máx |φₖ − φₖ₋₁|", "máx |φₖ − φ|", "Cota M·Lᵏ·hᵏ⁺¹/(k+1)!"]}
        rows={computed.table.map((row) => ({
          key: row.k,
          highlighted: row.k === k,
          cells: [row.k, row.step == null ? "—" : formatNumber(row.step, 4), formatNumber(row.error, 4), formatNumber(errorBound(M, L, h, row.k), 4)],
        }))}
      />
      <Steps>
        <MathBlock tex={`\\varphi_0(x)=${texNumber(y0)},\\qquad \\varphi_{k+1}(x)=${texNumber(y0)}+\\int_{${texNumber(x0)}}^{x}f\\big(s,\\varphi_k(s)\\big)\\,ds`} />
        <p>1. M y L se estiman en una malla de 41 × 41 puntos de R; L es una constante de Lipschitz de f respecto de y si ∂f/∂y está acotada.</p>
        <p>2. El teorema garantiza una única solución en |x − x₀| ≤ h = mín(a, b/M), y que los iterantes convergen a ella uniformemente con la cota de la tabla.</p>
        <p>3. Las integrales se calculan con la regla del trapecio en {computed.xs.length - 1} subintervalos{exact ? "; como f es un polinomio, además se dan exactos" : ""}.</p>
      </Steps>
    </>
  )
}
