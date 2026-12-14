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
import { parseIntegerIn, parsePositive } from "@/lib/tools/stats/inputs"

const FAMILIES = [
  { value: "newton-cotes", label: "Newton-Cotes cerrada" },
  { value: "gauss", label: "Gauss-Legendre" },
  { value: "lobatto", label: "Gauss-Lobatto" },
] as const

const DEFAULTS = { familia: "newton-cotes", n: "11", f: "1/(1 + x^2)", ruido: "0,001", semilla: "1" }

export function StabilityTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const family: RuleFamily = FAMILIES.find((item) => item.value === values.familia)?.value ?? "newton-cotes"
  const n = parseIntegerIn(values.n, "El número de nodos", 2, MAX_STABILITY_NODES)
  const fn = useMemo(() => compileFunction(values.f), [values.f])
  const noise = parsePositive(values.ruido, "El ruido")
  const seed = parseIntegerIn(values.semilla, "La semilla", 1, 1_000_000)

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Fórmula del experimento" value={family} onChange={(v) => setValue("familia", v)} options={FAMILIES} />
          <NumberField label="Número de nodos (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <TextField label="Función f(x) en [−1, 1]" value={values.f} onChange={(v) => setValue("f", v)} error={fn.ok ? null : fn.error} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Ruido ε" value={values.ruido} onChange={(v) => setValue("ruido", v)} error={noise.ok ? null : noise.error} />
            <NumberField label="Semilla del azar" value={values.semilla} onChange={(v) => setValue("semilla", v)} error={seed.ok ? null : seed.error} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {n.ok && fn.ok && noise.ok && seed.ok ? <Results family={family} n={n.value} f={fn.value.value} epsilon={noise.value} seed={seed.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ family, n, f, epsilon, seed }: { family: RuleFamily; n: number; f: (x: number) => number; epsilon: number; seed: number }) {
  const sweep = useMemo(() => stabilitySweep(MAX_STABILITY_NODES, -1, 1), [])
  const rule = ruleFor(family, n, -1, 1)
  const experiment = noiseExperiment(rule, f, epsilon, seed)
  const reference = referenceIntegral(f, -1, 1)
  const constant = experiment.worstError / epsilon
  const label = FAMILIES.find((item) => item.value === family)!.label
  const negative = rule.filter((node) => node.weight < 0).length

  return (
    <>
      <ResultCard
        label={`Constante de estabilidad Σ|wᵢ| de ${label} con ${n} nodos`}
        value={formatNumber(constant, 8)}
        detail={negative ? `${negative} pesos negativos: el mínimo posible es b − a = 2` : "Todos los pesos positivos: vale b − a = 2, el mínimo posible"}
      />
      <StatGrid>
        <Stat label="Peor error por el ruido, ε·Σ|wᵢ|" value={formatNumber(experiment.worstError, 4)} />
        <Stat label="Error por el ruido al azar" value={formatNumber(Math.abs(experiment.randomError), 4)} />
        <Stat label="Error de la fórmula sin ruido" value={formatNumber(Math.abs(experiment.clean - reference), 4)} />
      </StatGrid>
      <PlotChart
        yLog
        label="Constante de estabilidad según el número de nodos: Newton-Cotes crece exponencialmente y las de Gauss se quedan en 2"
        xLabel="número de nodos"
        series={[
          { label: "Newton-Cotes", markers: true, ...SERIES_STYLES[4], points: sweep.map((row) => ({ x: row.n, y: row.cotes })) },
          { label: "Gauss y Lobatto", markers: true, ...SERIES_STYLES[0], points: sweep.map((row) => ({ x: row.n, y: row.gauss })) },
        ]}
      />
      <DataTable
        caption="Σ|wᵢ| en [−1, 1] y pesos negativos de Newton-Cotes"
        columns={["n", "Newton-Cotes", "Pesos < 0", "Gauss", "Lobatto"]}
        rows={sweep.map((row) => ({ key: row.n, highlighted: row.n === n, cells: [row.n, formatNumber(row.cotes, 6), row.negative, formatNumber(row.gauss, 6), formatNumber(row.lobatto, 6)] }))}
      />
      <DataTable
        caption="El experimento: valores exactos, ruido añadido y peso de cada nodo"
        columns={["xᵢ", "wᵢ", "f(xᵢ)", "Ruido eᵢ"]}
        rows={rule.map((node, i) => ({ key: i, cells: [formatNumber(node.x, 6), formatNumber(node.weight, 6), formatNumber(f(node.x), 8), formatNumber(experiment.noise[i], 3)] }))}
      />
      <Steps title="Cota del error propagado">
        <MathBlock tex={"\\Big|\\sum_iw_i(f(x_i)+e_i)-\\sum_iw_if(x_i)\\Big|=\\Big|\\sum_iw_ie_i\\Big|\\le\\varepsilon\\sum_i|w_i|"} />
        <MathBlock tex={`\\varepsilon\\sum|w_i|=${texNumber(epsilon)}\\cdot ${texNumber(constant, 6)}=${texNumber(experiment.worstError, 4)}`} />
        <p>Si la fórmula integra las constantes, Σwᵢ = b − a. Con pesos positivos la constante es exactamente b − a; con pesos de distinto signo es mayor.</p>
      </Steps>
    </>
  )
}
