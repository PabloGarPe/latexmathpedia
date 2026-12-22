"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { parseNumberList } from "@/lib/tools/parse-number"
import { standardNormalQuantile } from "@/lib/tools/stats/normal"
import { estimate, validate, uniformEstimators, type Family } from "@/lib/tools/stats/estimation"
import { parseIntegerIn, parsePositive } from "@/lib/tools/stats/inputs"

const FAMILIES = [
  { value: "normal", label: "Normal N(μ, σ²)" },
  { value: "exponencial", label: "Exponencial (tasa λ)" },
  { value: "poisson", label: "Poisson (λ)" },
  { value: "bernoulli", label: "Bernoulli (p)" },
  { value: "geometrica", label: "Geométrica (p, nº de pruebas)" },
  { value: "uniforme", label: "Uniforme U(0, θ)" },
] as const

const DEFAULTS = { familia: "normal", datos: "2 4 4 4 5 5 7 9", theta: "1", n: "10" }
const f = formatNumber

export function EstimationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const family = (FAMILIES.some((x) => x.value === values.familia) ? values.familia : "normal") as Family
  const list = parseNumberList(values.datos)
  const problem = list.invalid ? `«${list.invalid}» no es un número.` : validate(family, list.values)
  const result = problem ? null : estimate(family, list.values)
  const theta = parsePositive(values.theta, "θ")
  const n = parseIntegerIn(values.n, "El tamaño n", 1, 100000)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Modelo" value={family} onChange={(v) => setValue("familia", v)} options={FAMILIES} />
          <TextAreaField label="Datos de la muestra" value={values.datos} onChange={(v) => setValue("datos", v)} rows={5} error={problem} hint="Separados por espacios o saltos de línea; decimales con coma o punto." />
          {family === "uniforme" && (
            <>
              <NumberField label="θ para comparar estimadores" value={values.theta} onChange={(v) => setValue("theta", v)} error={theta.ok ? null : theta.error} />
              <NumberField label="Tamaño de muestra n" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!result ? (
        <InvalidNotice>{problem ?? ""}</InvalidNotice>
      ) : (
        <>
          <ResultCard
            label="Estimación de máxima verosimilitud"
            statement={<span className="font-mono text-sm">{`n = ${result.n}, X̄ = ${f(result.mean)}`}</span>}
            value={result.estimates.map((e) => `${e.symbol}̂ = ${f(e.mle)}`).join(",  ")}
            detail={result.note}
          />
          <DataTable
            caption="Estimadores"
            columns={["Parámetro", "Momentos", "Máxima verosimilitud", "Error estándar asintótico", "IC asintótico 95 %"]}
            rows={result.estimates.map((e) => ({
              key: e.symbol,
              cells: [`${e.name} (${e.symbol})`, f(e.moments), f(e.mle), e.se == null ? "—" : f(e.se), e.se == null ? "—" : `[${f(e.mle - standardNormalQuantile(0.975) * e.se)}, ${f(e.mle + standardNormalQuantile(0.975) * e.se)}]`],
            }))}
          />
          <p className="text-sm text-muted-foreground">Logverosimilitud en el MLE: {f(result.logLikelihood)}{result.logLikelihoodMoments != null ? `; en el estimador de los momentos: ${Number.isFinite(result.logLikelihoodMoments) ? f(result.logLikelihoodMoments) : "−∞"}` : ""}.</p>
          {family === "uniforme" && theta.ok && n.ok && (
            <DataTable
              caption={`Calidad de los estimadores de θ = ${f(theta.value)} con n = ${n.value} (exacta)`}
              columns={["Estimador", "Sesgo", "Varianza", "ECM"]}
              rows={uniformEstimators(theta.value, n.value).map((u, i) => ({ key: `u${i}`, cells: [u.name, f(u.bias), f(u.variance), f(u.mse)] }))}
            />
          )}
          <Callout>El error estándar asintótico es 1/√(n·I(θ)) con I la información de Fisher del modelo; es una aproximación para muestras grandes.</Callout>
        </>
      )}
    </ToolLayout>
  )
}
