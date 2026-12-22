"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { parseNumberList } from "@/lib/tools/parse-number"
import { parseConfidence } from "@/lib/tools/stats/inputs"
import { bonferroni, oneWayAnova } from "@/lib/tools/stats/anova"

const DEFAULTS = { datos: "4 5 6 5\n6 7 8 7\n8 9 10 9", conf: "0,95" }
const f = formatNumber

export function AnovaTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const confidence = parseConfidence(values.conf)
  const lines = values.datos.split("\n").map((line) => line.trim()).filter(Boolean)
  const parsed = lines.map((line) => parseNumberList(line))
  const bad = parsed.find((p) => p.invalid != null)
  const result = !bad && confidence.ok && lines.length >= 2 ? oneWayAnova(parsed.map((p) => p.values), 1 - confidence.value) : null
  const alpha = confidence.ok ? 1 - confidence.value : 0.05
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Datos de cada grupo" value={values.datos} onChange={(v) => setValue("datos", v)} rows={7} error={bad ? `«${bad.invalid}» no es un número.` : lines.length < 2 ? "Escribe al menos dos grupos (uno por línea)." : null} hint="Una línea por grupo (tratamiento), con los datos separados por espacios." />
          <NumberField label="Nivel de confianza" value={values.conf} onChange={(v) => setValue("conf", v)} error={confidence.ok ? null : confidence.error} hint="1 − α, por ejemplo 0,95." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!result ? (
        <InvalidNotice>{bad ? `«${bad.invalid}» no es un número.` : !confidence.ok ? confidence.error : "Escribe al menos dos grupos."}</InvalidNotice>
      ) : "error" in result ? (
        <InvalidNotice>{result.error}</InvalidNotice>
      ) : (
        <>
          <ResultCard
            label={`H₀: todas las medias son iguales (α = ${f(alpha)})`}
            statement={<span className="font-mono text-sm">{`F = ${f(result.f)} con ${result.dfBetween} y ${result.dfWithin} g.l.`}</span>}
            value={result.rejects ? "Se rechaza H₀" : "No se rechaza H₀"}
            detail={`p-valor ${result.pValue < 1e-4 ? "< 0,0001" : f(result.pValue)}. Valor crítico F = ${f(result.fCritical)}. El factor explica el ${f(result.eta2 * 100)} % de la variabilidad.`}
          />
          <DataTable
            caption="Tabla ANOVA"
            columns={["Fuente", "Suma de cuadrados", "g.l.", "Media cuadrática", "F"]}
            rows={[
              { key: "b", cells: ["Entre grupos", f(result.ssBetween), String(result.dfBetween), f(result.msBetween), f(result.f)] },
              { key: "w", cells: ["Dentro (error)", f(result.ssWithin), String(result.dfWithin), f(result.msWithin), "—"] },
              { key: "t", cells: ["Total", f(result.ssTotal), String(result.total - 1), "—", "—"] },
            ]}
          />
          <DataTable caption="Resumen por grupo" columns={["Grupo", "n", "Media", "Cuasivarianza"]} rows={result.groups.map((g, i) => ({ key: `g${i}`, cells: [`Grupo ${i + 1}`, String(g.n), f(g.mean), f(g.variance)] }))} />
          {result.rejects && (
            <DataTable
              caption="Comparaciones por parejas (Bonferroni)"
              columns={["Pareja", "Diferencia de medias", "Intervalo", "¿Distintas?"]}
              rows={bonferroni(result, alpha).map((c) => ({ key: `${c.i}-${c.j}`, cells: [`${c.i + 1} − ${c.j + 1}`, f(c.difference), `[${f(c.low)}, ${f(c.high)}]`, c.significant ? "Sí" : "No"], highlighted: c.significant }))}
            />
          )}
          <Callout>Supone datos normales con la misma varianza en todos los grupos. Si rechazas H₀, solo sabes que alguna media difiere; las comparaciones por parejas dicen cuáles.</Callout>
        </>
      )}
    </ToolLayout>
  )
}
