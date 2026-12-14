"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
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
import { referenceIntegral } from "@/lib/tools/numeric/integration"
import { MAX_STABILITY_NODES, noiseExperiment, ruleFor, stabilitySweep, type RuleFamily } from "@/lib/tools/numeric/stability"
import { parseIntegerIn, parsePositive, parseReal } from "@/lib/tools/stats/inputs"

const FAMILIES = [
  { value: "newton-cotes", label: "Newton-Cotes cerrada" },
  { value: "gauss", label: "Gauss-Legendre" },
  { value: "lobatto", label: "Gauss-Lobatto" },
] as const

const DEFAULTS = { familia: "newton-cotes", n: "21", a: "0", b: "1", f: "1", ruido: "0,001", semilla: "1" }

export function StabilityTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const family: RuleFamily = FAMILIES.find((item) => item.value === values.familia)?.value ?? "newton-cotes"
  const n = parseIntegerIn(values.n, "El número de nodos", 2, MAX_STABILITY_NODES)
  const fn = useMemo(() => compileFunction(values.f), [values.f])
  const noise = parsePositive(values.ruido, "El ruido")
  const seed = parseIntegerIn(values.semilla, "La semilla", 1, 1_000_000)
  const a = parseReal(values.a, "α")
  const b = parseReal(values.b, "β")
  const order = a.ok && b.ok && a.value >= b.value ? "β tiene que ser mayor que α." : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Fórmula del experimento" value={family} onChange={(v) => setValue("familia", v)} options={FAMILIES} />
          <NumberField label="Número de nodos (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="α" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
            <NumberField label="β" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? order : b.error} />
          </div>
          <TextField label="Función f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={fn.ok ? null : fn.error} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Error en los datos δ" value={values.ruido} onChange={(v) => setValue("ruido", v)} error={noise.ok ? null : noise.error} />
            <NumberField label="Semilla del azar" value={values.semilla} onChange={(v) => setValue("semilla", v)} error={seed.ok ? null : seed.error} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {n.ok && fn.ok && noise.ok && seed.ok && a.ok && b.ok && !order ? <Results family={family} n={n.value} a={a.value} b={b.value} f={fn.value.value} delta={noise.value} seed={seed.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

// Por debajo de esto es redondeo, no error de la fórmula.
const errorText = (error: number) => formatNumber(error < 1e-12 ? 0 : error, 2)

function Results({ family, n, a, b, f, delta, seed }: { family: RuleFamily; n: number; a: number; b: number; f: (x: number) => number; delta: number; seed: number }) {
  const sweep = useMemo(() => stabilitySweep(MAX_STABILITY_NODES, a, b, f), [a, b, f])
  const rule = ruleFor(family, n, a, b)
  const experiment = noiseExperiment(rule, f, delta, seed)
  const reference = referenceIntegral(f, a, b)
  const constant = experiment.worstError / delta
  const label = FAMILIES.find((item) => item.value === family)!.label
  const negative = rule.filter((node) => node.weight < 0).length
  const best = formatNumber(b - a, 6)

  return (
    <>
      <ResultCard
        label={`Constante de estabilidad Kₙ = Σ|λᵢ| de ${label} con ${n} nodos`}
        value={formatNumber(constant, 8)}
        detail={negative ? `${negative} pesos negativos: el mínimo posible es β − α = ${best}` : `Todos los pesos positivos: vale β − α = ${best}, el mínimo posible`}
      />
      <StatGrid>
        <Stat label="Cota del error propagado, Kₙ·δ" value={formatNumber(experiment.worstError, 4)} />
        <Stat label="Q(f) sin errores" value={formatNumber(experiment.clean, 8)} />
        <Stat label="Q con el peor error posible" value={formatNumber(experiment.worstValue, 8)} />
        <Stat label="Error con ruido al azar" value={formatNumber(Math.abs(experiment.randomError), 4)} />
      </StatGrid>
      <PlotChart
        yLog
        label="Constante de estabilidad según el número de nodos: Newton-Cotes crece exponencialmente y las de Gauss no dependen de n"
        xLabel="número de nodos"
        series={[
          { label: "Newton-Cotes", markers: true, ...SERIES_STYLES[4], points: sweep.map((row) => ({ x: row.n, y: row.cotes })) },
          { label: "Gauss y Lobatto", markers: true, ...SERIES_STYLES[0], points: sweep.map((row) => ({ x: row.n, y: row.gauss })) },
        ]}
      />
      <DataTable
        caption={`Estabilidad y error de la fórmula sin ruido (integral de referencia ${formatNumber(reference, 8)})`}
        columns={["n", "Kₙ Newton-Cotes", "λ < 0", "Kₙ Gauss", "Error Newton-Cotes", "Error Gauss"]}
        rows={sweep.map((row) => ({
          key: row.n,
          highlighted: row.n === n,
          cells: [row.n, formatNumber(row.cotes, 6), row.negative, formatNumber(row.gauss, 6), errorText(row.cotesError), errorText(row.gaussError)],
        }))}
      />
      <DataTable
        caption="El experimento: valores exactos, peor perturbación y ruido al azar en cada nodo"
        columns={["xᵢ", "λᵢ", "f(xᵢ)", "Peor f̃ᵢ", "Ruido al azar"]}
        rows={rule.map((node, i) => ({
          key: i,
          cells: [formatNumber(node.x, 6), formatNumber(node.weight, 6), formatNumber(f(node.x), 8), formatNumber(f(node.x) + (node.weight < 0 ? -delta : delta), 8), formatNumber(experiment.noise[i], 3)],
        }))}
      />
      <Steps title="Cota del error propagado">
        <MathBlock tex={"Q(f)=\sum_i\lambda_if(x_i),\qquad |f(x_i)-\tilde f_i|\le\delta"} />
        <MathBlock tex={"|Q(f)-Q(\tilde f)|\le\delta\sum_i|\lambda_i|=K_n\,\delta"} />
        <p>La cota se alcanza tomando en cada nodo el error con el signo de su peso:</p>
        <MathBlock tex={`\tilde f_i=f(x_i)+\delta\,\mathrm{sg}(\lambda_i)\ \Rightarrow\ Q(\tilde f)=Q(f)+K_n\delta=${texNumber(experiment.clean, 6)}+${texNumber(experiment.worstError, 4)}=${texNumber(experiment.worstValue, 6)}`} />
        <MathBlock tex={"K_n=\int_\alpha^\beta\omega+2\sum_{\lambda_i<0}|\lambda_i|\qquad(\omega=1)"} />
      </Steps>
    </>
  )
}
