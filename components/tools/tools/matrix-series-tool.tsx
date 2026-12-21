"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { matrixTex, parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { formatNumber } from "@/lib/tools/format"
import {
  convergenceConditions,
  estimateLimit,
  FUNCTIONS,
  MAX_SIDE,
  matrixSeries,
  neumannTable,
  NORM_LABELS,
  parseSequence,
  powerTable,
  sequenceAt,
  SERIES,
  seriesChecks,
  termsForTolerance,
  type NormName,
  type SeriesFunction,
} from "@/lib/tools/numeric/matrix-series"
import { spectralRadius } from "@/lib/tools/numeric/iterative"
import { toReal } from "@/lib/tools/numeric/vector-norms"
import { parseIntegerIn, parsePositive } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "potencias", label: "Potencias Aᵏ y Aᵏ → 0" },
  { value: "sucesion", label: "Sucesión de matrices A_k con entradas en k" },
  { value: "neumann", label: "Serie de Neumann Σ Aᵏ = (I − A)⁻¹" },
  { value: "funcion", label: "f(A) = Σ aₖAᵏ" },
] as const
type Mode = (typeof MODES)[number]["value"]

const NORM_OPTIONS: { value: NormName; label: string }[] = [
  { value: "infinity", label: "Norma ∞" },
  { value: "one", label: "Norma 1" },
  { value: "two", label: "Norma 2" },
  { value: "frobenius", label: "Norma de Frobenius" },
]
const FUNCTION_OPTIONS = FUNCTIONS.map((value) => ({ value, label: SERIES[value].label }))

const DEFAULTS = {
  modo: "potencias",
  a: "0,5 10\n0 0,5",
  kmax: "40",
  seq: "(1/2)^k; 0\n0; (1/2)^k",
  norma: "infinity",
  eps: "0,000001",
  pmax: "10",
  f: "exp",
}

export function MatrixSeriesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "potencias"
  const norm: NormName = NORM_OPTIONS.find((item) => item.value === values.norma)?.value ?? "infinity"
  const f: SeriesFunction = FUNCTIONS.find((item) => item === values.f) ?? "exp"
  const a = useMemo(() => parseMatrix(values.a, MAX_SIDE), [values.a])
  const sequence = useMemo(() => parseSequence(values.seq), [values.seq])
  const kmax = parseIntegerIn(values.kmax, "El mayor k", 2, 200)
  const pmax = parseIntegerIn(values.pmax, "El mayor p", 1, 60)
  const eps = parsePositive(values.eps, "ε")
  const needsMatrix = mode !== "sucesion"
  const matrixError = !needsMatrix ? null : !a.ok ? a.error : a.value.length !== a.value[0].length ? "La matriz tiene que ser cuadrada." : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres ver" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {needsMatrix ? (
            <TextAreaField label="Matriz A" value={values.a} onChange={(v) => setValue("a", v)} error={matrixError} hint={`Cuadrada, hasta ${MAX_SIDE}×${MAX_SIDE}. Prueba (0,5 10; 0 0,5): ‖A‖∞ > 1 pero ρ = 0,5.`} />
          ) : (
            <TextAreaField label="A_k: una fila por línea, entradas con «;»" value={values.seq} onChange={(v) => setValue("seq", v)} error={sequence.ok ? null : sequence.error} hint="Escribe k como variable: (1+1/k)^k; 1/k." />
          )}
          {mode === "potencias" && <NumberField label="Mayor k de la tabla" value={values.kmax} onChange={(v) => setValue("kmax", v)} error={kmax.ok ? null : kmax.error} />}
          {mode === "neumann" && (
            <>
              <SelectField label="Norma" value={norm} onChange={(v) => setValue("norma", v)} options={NORM_OPTIONS} />
              <NumberField label="Mayor p de la tabla" value={values.pmax} onChange={(v) => setValue("pmax", v)} error={pmax.ok ? null : pmax.error} />
              <NumberField label="Error que se quiere garantizar ε" value={values.eps} onChange={(v) => setValue("eps", v)} error={eps.ok ? null : eps.error} />
            </>
          )}
          {mode === "funcion" && <SelectField label="Función f" value={f} onChange={(v) => setValue("f", v)} options={FUNCTION_OPTIONS} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "sucesion" ? (
        sequence.ok ? <SequenceResults entries={sequence.entries} /> : <InvalidNotice />
      ) : matrixError || !a.ok ? (
        <InvalidNotice>Corrige la matriz para ver el resultado.</InvalidNotice>
      ) : mode === "potencias" ? (
        kmax.ok ? <PowerResults a={a.value} kmax={kmax.value} /> : <InvalidNotice />
      ) : mode === "neumann" ? (
        pmax.ok && eps.ok ? <NeumannResults a={a.value} norm={norm} pmax={pmax.value} eps={eps.value} /> : <InvalidNotice />
      ) : (
        <FunctionResults a={a.value} f={f} />
      )}
    </ToolLayout>
  )
}

// 1, 2, …, 10 y luego saltos hasta kmax.
function powerSteps(kmax: number): number[] {
  const steps = new Set<number>()
  for (let k = 1; k <= Math.min(10, kmax); k++) steps.add(k)
  for (const k of [15, 20, 25, 30, 40, 50, 75, 100, 150, 200]) if (k < kmax) steps.add(k)
  steps.add(kmax)
  return [...steps].sort((x, y) => x - y)
}

function PowerResults({ a, kmax }: { a: Matrix; kmax: number }) {
  const table = useMemo(() => powerTable(a, powerSteps(kmax)), [a, kmax])
  const report = useMemo(() => convergenceConditions(a), [a])
  const { rows, radius } = table
  const labels: [NormName, string][] = [["one", "1"], ["two", "2"], ["infinity", "∞"], ["frobenius", "F"]]
  const peak = Math.max(...rows.map((row) => row.two))
  return (
    <>
      <ResultCard
        label={report.radiusBelowOne ? "Aᵏ → 0: converge a la matriz nula" : radius > 1 + 1e-9 ? "Aᵏ no converge a 0: se hace enorme" : "Aᵏ no tiende a 0"}
        value={`ρ(A) = ${formatNumber(radius, 6)}`}
        detail={
          report.radiusBelowOne
            ? report.anyInducedBelowOne
              ? "Además alguna norma inducida (1, 2 o ∞) da ‖A‖ < 1."
              : `Ninguna norma 1, 2 o ∞ de A baja de 1, pero la potencia sí: ‖Aᵏ‖₂ < 1 a partir de k = ${report.firstBelowOne ?? "—"}. Antes sube hasta ${formatNumber(peak, 4)}.`
            : "Con ρ(A) ≥ 1 la sucesión Aᵏ no tiende a 0."
        }
        statement={<MathBlock tex={`A=${matrixTex(a)}`} />}
      />
      <DataTable
        caption="Las cuatro condiciones equivalentes de Aᵏ → 0 (tema 4)"
        columns={["Condición", "¿Se cumple?"]}
        rows={[
          { key: "rho", cells: [`ρ(A) < 1  (ρ = ${formatNumber(radius, 6)})`, report.radiusBelowOne ? "Sí" : "No"] },
          { key: "limit", cells: [`‖A^${report.limit}‖₂ = ${formatNumber(report.atLimit, 3)} ≈ 0  (Aᵏv → 0)`, report.atLimit < 1e-6 ? "Sí" : "No"] },
          { key: "norm", cells: ["Existe una norma inducida con ‖A‖ < 1", report.anyInducedBelowOne ? "Sí (con las de abajo)" : report.radiusBelowOne ? "Sí, pero no es ninguna de 1, 2, ∞" : "No"] },
          ...labels.map(([name, label]) => ({ key: name, cells: [`‖A‖_${label} = ${formatNumber(report.values[name], 6)} < 1`, report.below[name] ? "Sí" : "No"] })),
        ]}
      />
      <DataTable
        caption="‖Aᵏ‖ en cada norma y ρ(A)ᵏ"
        columns={["k", "‖Aᵏ‖₁", "‖Aᵏ‖₂", "‖Aᵏ‖∞", "‖Aᵏ‖_F", "ρ(A)ᵏ"]}
        rows={rows.map((row) => ({ key: row.k, cells: [row.k, formatNumber(row.one, 5), formatNumber(row.two, 5), formatNumber(row.infinity, 5), formatNumber(row.frobenius, 5), formatNumber(row.radiusPower, 5)] }))}
      />
      <PlotChart
        yLog
        label="‖Aᵏ‖ y ρ(A)ᵏ frente a k, con el eje vertical logarítmico"
        xLabel="k"
        series={[
          { label: "‖Aᵏ‖₂", markers: true, ...SERIES_STYLES[0], points: rows.map((row) => ({ x: row.k, y: row.two })) },
          { label: "‖Aᵏ‖∞", ...SERIES_STYLES[1], points: rows.map((row) => ({ x: row.k, y: row.infinity })) },
          { label: "ρ(A)ᵏ", dash: "5 4", ...SERIES_STYLES[2], points: rows.map((row) => ({ x: row.k, y: row.radiusPower })) },
        ]}
      />
      <Steps title="Qué dice cada resultado">
        <MathBlock tex="A^k\to0\iff\rho(A)<1\iff\exists\,\|\cdot\|\text{ inducida con }\|A\|<1\iff A^kv\to0\ \ \forall v" />
        <p>
          Una matriz no normal puede tener ρ(A) &lt; 1 y ‖A‖ &gt; 1: las potencias suben antes de bajar (la «joroba»). Siempre se cumple ρ(A)ᵏ = ρ(Aᵏ) ≤ ‖Aᵏ‖, así que la curva de ρ(A)ᵏ queda por debajo.
        </p>
      </Steps>
    </>
  )
}

function SequenceResults({ entries }: { entries: ((k: number) => number)[][] }) {
  const estimate = useMemo(() => estimateLimit(entries), [entries])
  const ks = [1, 2, 3, 5, 10, 20, 50, 100, 1000]
  return (
    <>
      <ResultCard
        label={estimate.converges ? "La sucesión converge (límite aproximado)" : "La sucesión no parece converger"}
        value={estimate.limit ? <MathBlock display={false} tex={realMatrixTex(estimate.limit.map((row) => row.map((value) => Math.round(value * 1e5) / 1e5)), 5)} /> : "—"}
        detail={estimate.converges ? "Estimado con k = 10⁶: es un valor numérico, no una demostración." : "Alguna entrada crece, oscila o no se estabiliza entre k = 10⁴, 10⁵ y 10⁶."}
        statement={<MathBlock tex="A_k\to A\iff\text{cada entrada }(A_k)_{ij}\to a_{ij}" />}
      />
      <DataTable
        caption="Valores de A_k"
        columns={["k", "A_k"]}
        rows={ks.map((k) => ({ key: k, cells: [k, <MathBlock key="m" display={false} tex={realMatrixTex(sequenceAt(entries, k).map((row) => row.map((value) => Math.round(value * 1e6) / 1e6)), 6)} />] }))}
      />
      {estimate.limit && (
        <DataTable
          caption="Distancia al límite estimado (máximo de las entradas)"
          columns={["k", "máx |A_k − A|"]}
          rows={[1, 10, 100, 1000, 10000].map((k) => ({
            key: k,
            cells: [k, formatNumber(Math.max(...sequenceAt(entries, k).flat().map((value, i) => Math.abs(value - estimate.limit!.flat()[i]))), 4)],
          }))}
        />
      )}
      <Steps title="Cómo se estudia">
        <p>Una sucesión de matrices converge si y solo si lo hace cada entrada; equivale a que ‖A_k − A‖ → 0 en cualquier norma (todas son equivalentes).</p>
      </Steps>
    </>
  )
}

function NeumannResults({ a, norm, pmax, eps }: { a: Matrix; norm: NormName; pmax: number; eps: number }) {
  const ps = useMemo(() => Array.from({ length: pmax + 1 }, (_, p) => p), [pmax])
  const table = useMemo(() => neumannTable(a, norm, ps), [a, norm, ps])
  const { rows, exact, normA, radius } = table
  const needed = termsForTolerance(normA, eps)
  const converges = radius < 1 - 1e-9
  return (
    <>
      <ResultCard
        label={converges ? "La serie de Neumann converge a (I − A)⁻¹" : "La serie Σ Aᵏ no converge (ρ(A) ≥ 1)"}
        value={`‖A‖${NORM_LABELS[norm].replace("‖·‖", "")} = ${formatNumber(normA, 6)}`}
        detail={`ρ(A) = ${formatNumber(radius, 6)}. ${normA < 1 ? `Con esta norma, para que el error sea menor que ${formatNumber(eps, 3)} bastan p = ${needed} sumandos (hasta A^${needed}).` : converges ? "Con esta norma ‖A‖ ≥ 1: no hay cota, aunque la serie converge (prueba otra norma)." : ""}`}
        statement={<MathBlock tex={`\\sum_{k=0}^{p}A^k\\to(I-A)^{-1},\\qquad \\Big\\|(I-A)^{-1}-\\sum_{k=0}^{p}A^k\\Big\\|\\le\\frac{\\|A\\|^{p+1}}{1-\\|A\\|}`} />}
      />
      {exact && converges && <MathBlock tex={`(I-A)^{-1}=${realMatrixTex(exact, 6)}`} />}
      <DataTable
        caption={`Error de la suma parcial frente a la cota (norma ${NORM_OPTIONS.find((item) => item.value === norm)!.label.replace("Norma ", "")})`}
        columns={["p", "‖(I−A)⁻¹ − Σ‖", "Cota ‖A‖^{p+1}/(1−‖A‖)"]}
        rows={rows.map((row) => ({ key: row.p, highlighted: needed === row.p, cells: [row.p, formatNumber(row.error, 5), row.bound == null ? "—" : formatNumber(row.bound, 5)] }))}
      />
      <PlotChart
        yLog
        label="Error real y cota frente a p, con el eje vertical logarítmico"
        xLabel="p"
        series={[
          { label: "Error real", markers: true, ...SERIES_STYLES[0], points: rows.map((row) => ({ x: row.p, y: row.error })) },
          { label: "Cota", dash: "5 4", ...SERIES_STYLES[1], points: rows.filter((row) => row.bound != null).map((row) => ({ x: row.p, y: row.bound! })) },
        ]}
      />
      <Steps title="La serie y su cota">
        <MathBlock tex="(I-A)\sum_{k=0}^{p}A^k=I-A^{p+1}\ \Longrightarrow\ \sum_{k=0}^{\infty}A^k=(I-A)^{-1}\iff\rho(A)<1" />
        <MathBlock tex="\|A\|<1\ \Rightarrow\ \Big\|\sum_{k>p}A^k\Big\|\le\sum_{k>p}\|A\|^k=\frac{\|A\|^{p+1}}{1-\|A\|}\ \Rightarrow\ p\ge\frac{\ln\big(\varepsilon(1-\|A\|)\big)}{\ln\|A\|}-1" />
      </Steps>
    </>
  )
}

function FunctionResults({ a, f }: { a: Matrix; f: SeriesFunction }) {
  const real = useMemo(() => toReal(a), [a])
  const radius = useMemo(() => spectralRadius(a), [a])
  const result = useMemo(() => matrixSeries(real, f, radius), [real, f, radius])
  const info = SERIES[f]
  const checks = useMemo(() => (result.converges ? seriesChecks(real, f, result.value) : []), [real, f, result])
  return (
    <>
      <ResultCard
        label={result.converges ? `${info.label} aplicada a A (suma de ${result.terms} términos)` : `ρ(A) = ${formatNumber(radius, 6)} no es menor que r = ${info.radiusTex.replace("\\infty", "∞")}: la serie no converge`}
        value={result.converges ? <MathBlock display={false} tex={`f(A)=${realMatrixTex(result.value, 6)}`} /> : "—"}
        detail={`Radio de convergencia de la serie escalar r = ${info.radiusTex.replace("\\infty", "∞")}; la serie de matrices converge si ρ(A) < r (ρ(A) = ${formatNumber(radius, 6)}).`}
        statement={<MathBlock tex={`f(z)=${info.tex}=${info.seriesTex},\\qquad f(A)=\\sum a_kA^k`} />}
      />
      <StatGrid>
        <Stat label="ρ(A)" value={formatNumber(radius, 6)} />
        <Stat label="Radio r de la serie" value={info.radius === Infinity ? "∞" : formatNumber(info.radius, 3)} />
        <Stat label="Último término sumado" value={formatNumber(result.lastTerm, 3)} />
      </StatGrid>
      {checks.length > 0 && (
        <DataTable
          caption="Comprobación con una identidad que cumple la función (error máximo)"
          columns={["Identidad", "Error"]}
          rows={checks.map((check, i) => ({ key: i, cells: [<MathBlock key="t" display={false} tex={check.tex} />, formatNumber(check.error, 3)] }))}
        />
      )}
      <DataTable
        caption="Cuánto aporta cada término (la serie converge si esto tiende a 0)"
        columns={["Términos sumados", "Entrada mayor del último término"]}
        rows={result.partials.map((row) => ({ key: row.terms, cells: [row.terms, formatNumber(row.change, 4)] }))}
      />
      <Steps title="Cuándo se puede aplicar">
        <MathBlock tex="f(z)=\sum_{k\ge0}a_kz^k\ \text{con radio }r\quad\Longrightarrow\quad f(A)=\sum_{k\ge0}a_kA^k\ \text{converge si }\rho(A)<r" />
        <p>Si ρ(A) ≥ r la serie puede divergir (como 1/(1 − A) con un valor propio 1) y hay que usar otra definición de f(A).</p>
      </Steps>
    </>
  )
}
