"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { FunctionChart } from "@/components/tools/function-chart"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { CotesResults, parseFormula, PrecisionResults, RombergResults } from "@/components/tools/tools/integration-modes"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { compileFunction } from "@/lib/tools/numeric/expression"
import { MAX_COTES_NODES, MAX_ROMBERG_LEVELS } from "@/lib/tools/numeric/newton-cotes"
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

const MODES = [
  { value: "compuestas", label: "Reglas compuestas" },
  { value: "newton-cotes", label: "Newton-Cotes de n nodos" },
  { value: "romberg", label: "Extrapolación de Romberg" },
  { value: "grado", label: "Grado de precisión de una fórmula" },
] as const
type Mode = (typeof MODES)[number]["value"]

const KINDS = [
  { value: "cerrada", label: "Cerrada (con los extremos)" },
  { value: "abierta", label: "Abierta (sin los extremos)" },
] as const

const DEFAULTS = { modo: "compuestas", f: "exp(-x^2)", a: "0", b: "1", n: "4", regla: "simpson", tipo: "cerrada", nodos: "5", k: "5", formula: "-1/sqrt(3) 1\n1/sqrt(3) 1", ga: "-1", gb: "1" }
const MAX_N = 1000
const TABLE_ROWS = 101

export function IntegrationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "compuestas"
  const rule: QuadratureRule = values.regla === "trapecio" || values.regla === "punto-medio" ? values.regla : "simpson"
  const open = values.tipo === "abierta"
  const fn = useMemo(() => compileFunction(values.f), [values.f])
  const formula = useMemo(() => parseFormula(values.formula), [values.formula])
  // La fórmula del comprobador tiene su propio intervalo, normalmente [−1, 1].
  const checking = mode === "grado"
  const a = parseReal(checking ? values.ga : values.a, "a")
  const b = parseReal(checking ? values.gb : values.b, "b")
  const parsedN = parseIntegerIn(values.n, "n", 1, MAX_N)
  const n = parsedN.ok && rule === "simpson" && parsedN.value % 2 ? { ok: false as const, error: "Simpson necesita un número par de subintervalos." } : parsedN
  const nodes = parseIntegerIn(values.nodos, "El número de nodos", open ? 1 : 2, MAX_COTES_NODES)
  const levels = parseIntegerIn(values.k, "El número de filas", 1, MAX_ROMBERG_LEVELS)
  const order = a.ok && b.ok && !(a.value < b.value) ? "b tiene que ser mayor que a." : null
  const interval = a.ok && b.ok && !order
  const problem = fn.ok && a.ok && b.ok && !order ? { fn: fn.value.value, tex: fn.value.tex, a: a.value, b: b.value } : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres hacer" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {checking ? (
            <TextAreaField label="Fórmula: un «nodo peso» por línea" value={values.formula} onChange={(v) => setValue("formula", v)} error={formula.error} hint="Admite fracciones y expresiones sin espacios, como -sqrt(3/5) 5/9." rows={6} />
          ) : (
            <TextField label="Función f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={fn.ok ? null : fn.error} hint="Ej.: exp(-x^2), sin(x)/x, sqrt(1 + x^3)." />
          )}
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Límite a" value={checking ? values.ga : values.a} onChange={(v) => setValue(checking ? "ga" : "a", v)} error={a.ok ? null : a.error} />
            <NumberField label="Límite b" value={checking ? values.gb : values.b} onChange={(v) => setValue(checking ? "gb" : "b", v)} error={b.ok ? order : b.error} />
          </div>
          {mode === "compuestas" && (
            <>
              <SelectField label="Regla" value={rule} onChange={(v) => setValue("regla", v)} options={RULES} />
              <NumberField label="Subintervalos (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
            </>
          )}
          {mode === "newton-cotes" && (
            <>
              <SelectField label="Tipo" value={open ? "abierta" : "cerrada"} onChange={(v) => setValue("tipo", v)} options={KINDS} />
              <NumberField label="Número de nodos" value={values.nodos} onChange={(v) => setValue("nodos", v)} error={nodes.ok ? null : nodes.error} />
            </>
          )}
          {mode === "romberg" && <NumberField label="Filas de la tabla" value={values.k} onChange={(v) => setValue("k", v)} error={levels.ok ? null : levels.error} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "compuestas" && (problem && n.ok ? <Results {...problem} n={n.value} rule={rule} /> : <InvalidNotice />)}
      {mode === "newton-cotes" && (problem && nodes.ok ? <CotesResults problem={problem} nodes={nodes.value} open={open} /> : <InvalidNotice />)}
      {mode === "romberg" && (problem && levels.ok ? <RombergResults problem={problem} levels={levels.value} /> : <InvalidNotice />)}
      {checking && (interval && a.ok && b.ok && !formula.error ? <PrecisionResults rule={formula.rule} a={a.value} b={b.value} /> : <InvalidNotice />)}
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
