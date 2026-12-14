"use client"

import { useMemo } from "react"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { FunctionChart, type ChartPoint } from "@/components/tools/function-chart"
import { MathBlock } from "@/components/tools/math-block"
import { RootsConvergence } from "@/components/tools/tools/roots-convergence"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { aitken, steffensen } from "@/lib/tools/numeric/convergence"
import { compileFunction } from "@/lib/tools/numeric/expression"
import { bisection, bisectionIterations, falsePosition, fixedPoint, newton, secant, type RootMethod, type RootResult } from "@/lib/tools/numeric/roots"
import { parseIntegerIn, parsePositive, parseReal } from "@/lib/tools/stats/inputs"

const METHODS = [
  { value: "biseccion", label: "Bisección" },
  { value: "falsa-posicion", label: "Falsa posición (regula falsi)" },
  { value: "newton", label: "Newton-Raphson" },
  { value: "secante", label: "Secante" },
  { value: "punto-fijo", label: "Punto fijo (x = g(x))" },
  { value: "aitken", label: "Aitken Δ² (x = g(x))" },
  { value: "steffensen", label: "Steffensen (x = g(x))" },
] as const
const isMethod = (value: string): value is RootMethod => METHODS.some((method) => method.value === value)

const DEFAULTS = { metodo: "biseccion", f: "x^2 - 2", g: "cos(x)", a: "1", b: "2", x0: "1", x1: "2", tol: "0,000001", max: "50" }
const MAX_ITERATIONS = 200

export function RootsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const method: RootMethod = isMethod(values.metodo) ? values.metodo : "biseccion"
  const bracket = method === "biseccion" || method === "falsa-posicion"

  const fixed = method === "punto-fijo" || method === "aitken" || method === "steffensen"
  const fn = useMemo(() => compileFunction(fixed ? values.g : values.f), [fixed, values.f, values.g])
  const a = useMemo(() => parseReal(values.a, "a"), [values.a])
  const b = useMemo(() => parseReal(values.b, "b"), [values.b])
  const x0 = useMemo(() => parseReal(values.x0, method === "secante" ? "x₀" : "El punto inicial"), [values.x0, method])
  const x1 = useMemo(() => parseReal(values.x1, "x₁"), [values.x1])
  const tolerance = useMemo(() => parsePositive(values.tol, "La tolerancia"), [values.tol])
  const max = useMemo(() => parseIntegerIn(values.max, "El máximo de iteraciones", 1, MAX_ITERATIONS), [values.max])

  const result = useMemo<RootResult | null>(() => {
    if (!fn.ok || !tolerance.ok || !max.ok) return null
    const options = { tolerance: tolerance.value, maxIterations: max.value }
    if (bracket) {
      if (!a.ok || !b.ok) return null
      return (method === "biseccion" ? bisection : falsePosition)(fn.value.value, a.value, b.value, options)
    }
    if (!x0.ok) return null
    if (method === "newton") return newton(fn.value.withDerivative, x0.value, options)
    if (method === "punto-fijo") return fixedPoint(fn.value.withDerivative, x0.value, options)
    if (method === "aitken") return aitken(fn.value.value, x0.value, options)
    if (method === "steffensen") return steffensen(fn.value.value, x0.value, options)
    return x1.ok ? secant(fn.value.value, x0.value, x1.value, options) : null
  }, [fn, a, b, x0, x1, tolerance, max, method, bracket, fixed])

  // Zona del gráfico: el intervalo (con margen) o las aproximaciones.
  const domain = useMemo<[number, number] | null>(() => {
    if (bracket && a.ok && b.ok && a.value < b.value) {
      const margin = (b.value - a.value) * 0.25
      return [a.value - margin, b.value + margin]
    }
    const xs = [...(result?.iterates ?? []), ...(x0.ok ? [x0.value] : []), ...(!bracket && method === "secante" && x1.ok ? [x1.value] : [])].filter((x) => Number.isFinite(x) && Math.abs(x) < 1e6)
    if (xs.length === 0) return null
    const low = Math.min(...xs)
    const high = Math.max(...xs)
    const half = Math.max((high - low) / 2, 0.5) * 1.4
    return [(low + high) / 2 - half, (low + high) / 2 + half]
  }, [bracket, a, b, x0, x1, method, result])

  // Con punto fijo se dibuja h(x) = g(x) − x: el punto fijo es donde h corta el eje X.
  const chartFn = useMemo(() => {
    if (!fn.ok) return null
    const base = fn.value.value
    return fixed ? (x: number) => base(x) - x : base
  }, [fn, fixed])

  const points = useMemo<ChartPoint[]>(() => {
    if (!chartFn || !result) return []
    const list: ChartPoint[] = result.iterates.slice(0, 40).map((x) => ({ x, y: chartFn(x) }))
    if (result.root != null) list.push({ x: result.root, y: 0, highlight: true })
    return list
  }, [chartFn, result])

  const lastError = result?.rows.length ? result.rows[result.rows.length - 1][result.columns.length - 1] : null
  const digitsOf = (value: number) => formatNumber(value, 8)

  // El enunciado va dentro de la tarjeta del resultado (#476): f(x) en [a, b].
  const statement = fn.ok ? (
    <div className="overflow-x-auto">
      <MathBlock tex={`${fixed ? "g" : "f"}(x)=${fn.value.tex}${bracket && a.ok && b.ok ? `\\quad\\text{en }[${texNumber(a.value)},\\,${texNumber(b.value)}]` : ""}`} display={false} />
    </div>
  ) : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Método" value={method} onChange={(v) => setValue("metodo", v)} options={METHODS} />
          {fixed ? (
            <TextField label="Función g(x)" value={values.g} onChange={(v) => setValue("g", v)} error={fn.ok ? null : fn.error} hint="Se resuelve x = g(x). Ej.: cos(x), (x + 2/x)/2, sqrt(x + 2)." />
          ) : (
            <TextField label="Función f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={fn.ok ? null : fn.error} hint="Se resuelve f(x) = 0. Ej.: cos(x) - x, x^3 - 2x - 5, e^x - 3." />
          )}
          {bracket ? (
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Extremo a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
              <NumberField label="Extremo b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? null : b.error} />
            </div>
          ) : method === "newton" || fixed ? (
            <NumberField label="Punto inicial (x₀)" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0.ok ? null : x0.error} />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Primer punto (x₀)" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0.ok ? null : x0.error} />
              <NumberField label="Segundo punto (x₁)" value={values.x1} onChange={(v) => setValue("x1", v)} error={x1.ok ? null : x1.error} />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Tolerancia" value={values.tol} onChange={(v) => setValue("tol", v)} error={tolerance.ok ? null : tolerance.error} hint="También vale 1e-6." />
            <NumberField label="Máx. iteraciones" value={values.max} onChange={(v) => setValue("max", v)} error={max.ok ? null : max.error} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {statement && !(result?.root != null && tolerance.ok) && <div className="overflow-x-auto text-sm text-muted-foreground">{statement}</div>}
      {result ? (
        <>
          {result.root != null && tolerance.ok ? (
            <ResultCard
              statement={statement}
              label={fixed ? "Punto fijo aproximado" : "Raíz aproximada"}
              value={formatNumber(result.root, 10)}
              detail={`${fixed ? "|g(x) − x|" : "f(raíz)"} ≈ ${formatNumber(result.residual ?? NaN, 3)} · ${result.rows.length} ${result.rows.length === 1 ? "iteración" : "iteraciones"}${result.converged ? ` · error por debajo de ${formatNumber(tolerance.value)}` : ""}`}
            />
          ) : null}
          {result.problem && (
            <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
              {result.problem}
            </p>
          )}
          <StatGrid>
            <Stat label="Iteraciones" value={String(result.rows.length)} />
            <Stat label={method === "biseccion" ? "Cota del error (b − a)/2ⁿ" : "Último error |xₙ₊₁ − xₙ|"} value={lastError == null ? "—" : formatNumber(lastError)} />
            <Stat
              label={method === "biseccion" ? "Iteraciones previstas" : fixed ? "|g(x) − x|" : "|f(raíz)|"}
              value={method === "biseccion" ? (a.ok && b.ok && tolerance.ok && b.value > a.value ? String(bisectionIterations(a.value, b.value, tolerance.value)) : "—") : result.residual == null ? "—" : formatNumber(result.residual, 3)}
            />
          </StatGrid>
          {domain && chartFn && (
            <FunctionChart
              fn={chartFn}
              domain={domain}
              points={points}
              label={`Gráfica de ${fixed ? "g(x) − x" : "f(x)"} con las aproximaciones del método${result.root != null ? ` y la raíz en x = ${formatNumber(result.root, 6)}` : ""}`}
            />
          )}
          {result.rows.length > 0 && (
            <DataTable
              caption="Iteraciones"
              moreLabel={`Ver las ${result.rows.length} iteraciones`}
              columns={result.columns}
              rows={result.rows.map((row, index) => ({
                key: index,
                highlighted: index === result.rows.length - 1 && result.converged,
                cells: row.map((value, column) => (column === 0 ? String(value) : digitsOf(value))),
              }))}
            />
          )}
          {fn.ok && tolerance.ok && max.ok && (
            <RootsConvergence
              method={method}
              fn={fn.value}
              result={result}
              starts={{ a: a.ok ? a.value : NaN, b: b.ok ? b.value : NaN, x0: x0.ok ? x0.value : NaN, x1: x1.ok ? x1.value : NaN }}
              options={{ tolerance: tolerance.value, maxIterations: max.value }}
            />
          )}
          {fn.ok && (
            <Steps>
              {steps(result, method).map((line, index) => (
                <MathBlock key={index} tex={line} />
              ))}
            </Steps>
          )}
        </>
      ) : (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Corrige los campos marcados para ver el resultado.</p>
      )}
    </ToolLayout>
  )
}

function steps(result: RootResult, method: RootMethod): string[] {
  const first = result.rows[0]
  const n = (value: number) => texNumber(value, 8)
  const formula: Record<RootMethod, string> = {
    biseccion: "c_n=\\frac{a_n+b_n}{2},\\qquad \\text{se queda con el tramo donde } f \\text{ cambia de signo; error}\\le\\frac{b_n-a_n}{2}",
    "falsa-posicion": "c_n=\\frac{a_n\\,f(b_n)-b_n\\,f(a_n)}{f(b_n)-f(a_n)}\\qquad \\text{(corte con el eje X de la cuerda)}",
    newton: "x_{n+1}=x_n-\\frac{f(x_n)}{f'(x_n)}",
    secante: "x_{n+1}=x_n-f(x_n)\\,\\frac{x_n-x_{n-1}}{f(x_n)-f(x_{n-1})}",
    "punto-fijo": "x_{n+1}=g(x_n),\\qquad \\text{converge si } |g'(x)|<1 \\text{ cerca del punto fijo}",
    aitken: "\\hat x_n=x_n-\\frac{(x_{n+1}-x_n)^2}{x_{n+2}-2x_{n+1}+x_n},\\qquad x_{n+1}=g(x_n)",
    steffensen: "x_{n+1}=x_n-\\frac{(g(x_n)-x_n)^2}{g(g(x_n))-2g(x_n)+x_n}",
  }
  const lines = [formula[method]]
  if (first) {
    if (method === "biseccion") lines.push(`c_1=\\frac{${n(first[1])}+${n(first[2])}}{2}=${n(first[3])},\\qquad f(c_1)=${n(first[4])}`)
    else if (method === "falsa-posicion") lines.push(`c_1=${n(first[3])},\\qquad f(c_1)=${n(first[4])}`)
    else if (method === "aitken") lines.push(`\\hat x_0=${n(first[4])}`)
    else if (method === "steffensen") lines.push(`x_0=${n(first[1])},\\ g(x_0)=${n(first[2])},\\ g(g(x_0))=${n(first[3])}\\ \\Rightarrow\\ x_1=${n(first[4])}`)
    else if (method === "punto-fijo") lines.push(`x_0=${n(first[1])},\\ x_1=g(x_0)=${n(first[2])},\\qquad |g'(x_0)|=${n(first[3])}`)
    else if (method === "newton") lines.push(`x_1=${n(first[1])}-\\frac{${n(first[2])}}{${n(first[3])}}=${n(first[4])}`)
    else lines.push(`x_0=${n(first[1])},\\ x_1=${n(first[2])},\\ f(x_1)=${n(first[3])}\\ \\Rightarrow\\ x_2=${n(first[4])}`)
  }
  if (result.root != null) lines.push(`\\text{Parada tras }${result.rows.length}\\text{ iteraciones: }x\\approx ${texNumber(result.root, 10)}`)
  return lines
}
