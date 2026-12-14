"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { FunctionChart } from "@/components/tools/function-chart"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { compileFunction } from "@/lib/tools/numeric/expression"
import { expectedDegree, gaussRule, MAX_GAUSS_NODES, minNodes, onInterval, stabilityConstant, type GaussFamily } from "@/lib/tools/numeric/gauss"
import { referenceIntegral } from "@/lib/tools/numeric/integration"
import { applyRule, cotesRule, MAX_COTES_NODES } from "@/lib/tools/numeric/newton-cotes"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const FAMILIES = [
  { value: "legendre", label: "Gauss-Legendre (sin nodos fijos)" },
  { value: "radau-izquierda", label: "Gauss-Radau con x = a" },
  { value: "radau-derecha", label: "Gauss-Radau con x = b" },
  { value: "lobatto", label: "Gauss-Lobatto (con a y b)" },
] as const

const DEFAULTS = { familia: "legendre", n: "3", f: "exp(x)", a: "-1", b: "1" }

const DEGREE: Record<GaussFamily, string> = { legendre: "2n − 1", "radau-izquierda": "2n − 2", "radau-derecha": "2n − 2", lobatto: "2n − 3" }

export function GaussTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const family: GaussFamily = FAMILIES.find((item) => item.value === values.familia)?.value ?? "legendre"
  const n = parseIntegerIn(values.n, "El número de nodos", minNodes(family), MAX_GAUSS_NODES)
  const fn = useMemo(() => compileFunction(values.f), [values.f])
  const a = parseReal(values.a, "a")
  const b = parseReal(values.b, "b")
  const order = a.ok && b.ok && !(a.value < b.value) ? "b tiene que ser mayor que a." : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Fórmula" value={family} onChange={(v) => setValue("familia", v)} options={FAMILIES} />
          <NumberField label="Número de nodos (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <TextField label="Función f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={fn.ok ? null : fn.error} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Límite a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
            <NumberField label="Límite b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? order : b.error} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {n.ok && fn.ok && a.ok && b.ok && !order ? <Results family={family} n={n.value} fn={fn.value.value} tex={fn.value.tex} a={a.value} b={b.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ family, n, fn, tex, a, b }: { family: GaussFamily; n: number; fn: (x: number) => number; tex: string; a: number; b: number }) {
  const standard = gaussRule(family, n)
  const rule = onInterval(standard, a, b)
  const value = applyRule(rule, fn)
  const reference = referenceIntegral(fn, a, b)
  const label = FAMILIES.find((item) => item.value === family)!.label
  const counts = Array.from({ length: Math.min(n + 6, MAX_COTES_NODES) - 1 }, (_, i) => i + 2)
  const comparison = counts.map((count) => ({
    count,
    gauss: applyRule(onInterval(gaussRule(family, count), a, b), fn),
    cotes: applyRule(cotesRule(count, false, a, b), fn),
  }))
  const error = (approx: number) => Math.max(1e-17, Math.abs(approx - reference))

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\int_{${texNumber(a)}}^{${texNumber(b)}}${tex}\\,dx`} />}
        label={`${label.split(" (")[0]} con ${n} ${n === 1 ? "nodo" : "nodos"}`}
        value={Number.isFinite(value) ? formatNumber(value, 12) : "No se puede calcular"}
        detail={Number.isFinite(value) && Number.isFinite(reference) ? `Error ${formatNumber(Math.abs(value - reference), 3)}` : undefined}
      />
      <StatGrid>
        <Stat label={`Grado de precisión ${DEGREE[family]}`} value={String(expectedDegree(family, n))} />
        <Stat label="Constante de estabilidad Σ|wᵢ| = b − a" value={formatNumber(stabilityConstant(rule), 8)} />
        <Stat label="Valor de referencia" value={formatNumber(reference, 12)} />
      </StatGrid>
      <DataTable
        caption="Nodos y pesos en [−1, 1] y trasladados a [a, b]"
        columns={["i", "tᵢ en [−1, 1]", "Peso en [−1, 1]", "xᵢ en [a, b]", "wᵢ"]}
        rows={rule.map((node, i) => ({ key: i, cells: [i, formatNumber(standard[i].x, 12), formatNumber(standard[i].weight, 12), formatNumber(node.x, 10), formatNumber(node.weight, 10)] }))}
      />
      <FunctionChart fn={fn} domain={[a - (b - a) * 0.08, b + (b - a) * 0.08]} points={rule.map((node) => ({ x: node.x, y: fn(node.x) }))} label="Función y nodos de la cuadratura" />
      <PlotChart
        yLog
        label="Error de la fórmula de Gauss y de la de Newton-Cotes cerrada con el mismo número de nodos"
        xLabel="número de nodos"
        series={[
          { label: "Gauss", markers: true, ...SERIES_STYLES[0], points: comparison.map((row) => ({ x: row.count, y: error(row.gauss) })) },
          { label: "Newton-Cotes", markers: true, ...SERIES_STYLES[1], points: comparison.map((row) => ({ x: row.count, y: error(row.cotes) })) },
        ]}
      />
      <DataTable
        caption="Gauss frente a Newton-Cotes cerrada con el mismo número de nodos: valor (y error)"
        columns={["Nodos", "Gauss", "Newton-Cotes"]}
        rows={comparison.map((row) => ({
          key: row.count,
          highlighted: row.count === n,
          cells: [row.count, `${formatNumber(row.gauss, 10)} (${formatNumber(Math.abs(row.gauss - reference), 2)})`, `${formatNumber(row.cotes, 10)} (${formatNumber(Math.abs(row.cotes - reference), 2)})`],
        }))}
      />
      <Steps title="De dónde salen los nodos">
        {family === "legendre" && <MathBlock tex={"P_n(t_i)=0,\\qquad w_i=\\frac{2}{(1-t_i^2)\\,P_n'(t_i)^2}"} />}
        {(family === "radau-izquierda" || family === "radau-derecha") && (
          <>
            <MathBlock tex={"t_0=-1,\\quad w_0=\\frac{2}{n^2};\\qquad \\frac{P_{n-1}(t_i)+P_n(t_i)}{1+t_i}=0,\\quad w_i=\\frac{1-t_i}{n^2\\,P_{n-1}(t_i)^2}"} />
            {family === "radau-derecha" && <p>La fórmula con el extremo derecho es la simétrica de esta: t → −t.</p>}
          </>
        )}
        {family === "lobatto" && <MathBlock tex={"t=\\pm1\\ \\text{y}\\ P_{n-1}'(t_i)=0,\\qquad w_i=\\frac{2}{n(n-1)\\,P_{n-1}(t_i)^2}"} />}
        <MathBlock tex={"x_i=\\frac{a+b}{2}+\\frac{b-a}{2}t_i,\\qquad w_i^{[a,b]}=\\frac{b-a}{2}w_i"} />
      </Steps>
    </>
  )
}
