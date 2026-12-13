"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { FunctionChart } from "@/components/tools/function-chart"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { compileFunction } from "@/lib/tools/numeric/expression"
import { approximant, integrate, quadratureNodes, referenceIntegral, type QuadratureRule } from "@/lib/tools/numeric/integration"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const RULES = [
  { value: "trapecio", label: "Trapecio" },
  { value: "simpson", label: "Simpson 1/3" },
  { value: "punto-medio", label: "Punto medio" },
] as const

const FORMULAS: Record<QuadratureRule, string> = {
  trapecio: "T_n=\\frac h2\\Big[f(x_0)+2\\sum_{i=1}^{n-1}f(x_i)+f(x_n)\\Big]",
  simpson: "S_n=\\frac h3\\Big[f(x_0)+4\\sum_{i\\text{ impar}}f(x_i)+2\\sum_{i\\text{ par}}f(x_i)+f(x_n)\\Big]",
  "punto-medio": "M_n=h\\sum_{i=0}^{n-1}f\\Big(x_i+\\frac h2\\Big)",
}

const DEFAULTS = { f: "exp(-x^2)", a: "0", b: "1", n: "4", regla: "simpson" }
const MAX_N = 1000
const TABLE_ROWS = 101

export function IntegrationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const rule: QuadratureRule = values.regla === "trapecio" || values.regla === "punto-medio" ? values.regla : "simpson"
  const fn = useMemo(() => compileFunction(values.f), [values.f])
  const a = parseReal(values.a, "a")
  const b = parseReal(values.b, "b")
  const parsedN = parseIntegerIn(values.n, "n", 1, MAX_N)
  const n = parsedN.ok && rule === "simpson" && parsedN.value % 2 ? { ok: false as const, error: "Simpson necesita un número par de subintervalos." } : parsedN
  const order = a.ok && b.ok && !(a.value < b.value) ? "b tiene que ser mayor que a." : null
  const ready = fn.ok && a.ok && b.ok && !order && n.ok

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Función f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={fn.ok ? null : fn.error} hint="Ej.: exp(-x^2), sin(x)/x, sqrt(1 + x^3)." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Límite a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
            <NumberField label="Límite b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? order : b.error} />
          </div>
          <SelectField label="Regla" value={rule} onChange={(v) => setValue("regla", v)} options={RULES} />
          <NumberField label="Subintervalos (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready ? <Results fn={fn.value.value} tex={fn.value.tex} a={a.value} b={b.value} n={n.value} rule={rule} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ fn, tex, a, b, n, rule }: { fn: (x: number) => number; tex: string; a: number; b: number; n: number; rule: QuadratureRule }) {
  const value = integrate(rule, fn, a, b, n)
  const reference = referenceIntegral(fn, a, b)
  const h = (b - a) / n
  const nodes = quadratureNodes(rule, a, b, n)
  const margin = (b - a) * 0.08

  if (!Number.isFinite(value)) {
    return <ResultCard label="Integral aproximada" value="No se puede calcular" detail="La función no está definida en alguno de los nodos (prueba el punto medio si el problema está en un extremo)." />
  }

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\int_{${texNumber(a)}}^{${texNumber(b)}}${tex}\\,dx`} />}
        label="Integral aproximada"
        value={formatNumber(value, 10)} detail={`Con h = ${formatNumber(h)} y ${nodes.length} evaluaciones de f`} />
      <StatGrid>
        <Stat label="Valor de referencia" value={Number.isFinite(reference) ? formatNumber(reference, 10) : "—"} />
        <Stat label="Error absoluto" value={Number.isFinite(reference) ? formatNumber(Math.abs(value - reference), 3) : "—"} />
      </StatGrid>
      <FunctionChart
        fn={fn}
        fill={approximant(rule, fn, a, b, n)}
        domain={[a - margin, b + margin]}
        points={n <= 40 ? nodes.map((node) => ({ x: node.x, y: fn(node.x) })) : []}
        label="Función, nodos y área que integra la regla elegida"
      />
      <DataTable
        caption="Las tres reglas con n, 2n y 4n subintervalos: valor y error"
        columns={["Regla", `n = ${n}`, `n = ${2 * n}`, `n = ${4 * n}`]}
        rows={RULES.map((item) => ({
          key: item.value,
          highlighted: item.value === rule,
          cells: [
            item.label,
            ...[n, 2 * n, 4 * n].map((steps) => {
              if (item.value === "simpson" && steps % 2) return "n impar"
              const result = integrate(item.value, fn, a, b, steps)
              return `${formatNumber(result, 8)} (${formatNumber(Math.abs(result - reference), 2)})`
            }),
          ],
        }))}
      />
      <DataTable
        caption={nodes.length > TABLE_ROWS ? `Primeros ${TABLE_ROWS} nodos con su peso` : "Nodos, valores de la función y pesos"}
        columns={["i", "xᵢ", "f(xᵢ)", "Peso"]}
        rows={nodes.slice(0, TABLE_ROWS).map((node, i) => ({ key: i, cells: [i, formatNumber(node.x), formatNumber(fn(node.x), 8), formatNumber(node.weight)] }))}
      />
      <Steps>
        <MathBlock tex={`h=\\frac{b-a}{n}=${texNumber(h)}`} />
        <MathBlock tex={FORMULAS[rule]} />
        <MathBlock tex={`\\int_{${texNumber(a)}}^{${texNumber(b)}}f(x)\\,dx\\approx ${texNumber(value, 10)}`} />
      </Steps>
    </>
  )
}
