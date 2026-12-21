"use client"

import { useMemo } from "react"
import { curvePoints, errorOf, integralText, numberText, Why } from "@/components/tools/analysis-parts"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { analyseSequence, plotWindow, type Sequence, type SequenceReport, type Trend } from "@/lib/tools/analysis/function-sequences"
import { parsePieces, pieceBreaks, piecesTex, piecewise } from "@/lib/tools/analysis/piecewise"

const DEFAULTS = { f: "de 1/n a 2/n: n", limite: "de 0 a 2: 0" }
const EXAMPLES = [
  { label: "n·χ[1/n, 2/n]", values: { f: "de 1/n a 2/n: n", limite: "de 0 a 2: 0" } },
  { label: "(1/n)·χ[0, n]", values: { f: "de 0 a n: 1/n", limite: "de 0 a inf: 0" } },
  { label: "(1/n)·χ[0, ∞)", values: { f: "de 0 a inf: 1/n", limite: "de 0 a inf: 0" } },
  { label: "χ[0, n]", values: { f: "de 0 a n: 1", limite: "de 0 a inf: 1" } },
  { label: "xⁿ en [0, 1]", values: { f: "de 0 a 1: x^n", limite: "de 0 a 1: 0" } },
  { label: "x^(−1−1/n)", values: { f: "de 1 a inf: x^(-1-1/n)", limite: "de 1 a inf: 1/x" } },
  { label: "(1 + x/n)⁻ⁿ", values: { f: "de 0 a 1: (1+x/n)^(-n)", limite: "de 0 a 1: exp(-x)" } },
]
const PLOTTED = [1, 2, 5, 10]

export function ConvergenceTheoremsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const pieces = useMemo(() => parsePieces(values.f, "n", [1, 2, 10, 100]), [values.f])
  const limit = useMemo(() => parsePieces(values.limite), [values.limite])
  const report = useMemo(() => (pieces.ok && limit.ok ? analyseSequence({ pieces: pieces.value, limit: limit.value }) : null), [pieces, limit])
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="fₙ(x), un tramo por línea" value={values.f} onChange={(v) => setValue("f", v)} error={errorOf(pieces)} rows={3} hint="«de 1/n a 2/n: n». Los extremos pueden llevar n o ser inf; fuera vale 0." />
          <TextAreaField label="Límite puntual f(x)" value={values.limite} onChange={(v) => setValue("limite", v)} error={errorOf(limit)} rows={2} hint="El que tú calcules: se comprueba con números." />
          <ExampleButtons
            examples={EXAMPLES}
            onPick={(example) => {
              setValue("f", example.f)
              setValue("limite", example.limite)
            }}
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {report === null || !pieces.ok || !limit.ok ? <InvalidNotice /> : "error" in report ? <InvalidNotice>{report.error}</InvalidNotice> : <Results report={report} sequence={{ pieces: pieces.value, limit: limit.value }} />}
    </ToolLayout>
  )
}

const trendText = (trend: Trend) => (trend.kind === "dudosa" ? "no se ve un límite claro" : `parece tender a ${numberText(trend.value, 4)}`)

function Results({ report, sequence }: { report: SequenceReport; sequence: Sequence }) {
  const limit = sequence.limit!
  const f = piecewise(limit)
  const [from, to] = plotWindow(sequence)
  // Con un dominio infinito, la ventana llega donde llegan las f_n dibujadas.
  const ends = PLOTTED.flatMap((n) => pieceBreaks(sequence.pieces, n))
  const right = to >= 50 ? Math.max(5, ...ends.map((x) => x * 1.1)) : to
  const left = from <= -50 ? Math.min(-5, ...ends.map((x) => x * 1.1)) : from
  const { monotone, dominated, exchange, limitIntegral, integralTrend, supTrend, pointwise } = report
  const x = (value: number) => numberText(value, 3)
  const monotoneTheorem = monotone.kind === "creciente" && report.nonnegative
  const last = report.envelope[report.envelope.length - 1]
  return (
    <>
      <ResultCard
        label="¿Coincide lím ∫ fₙ con ∫ f?"
        value={pointwise!.holds === "no" ? "revisa el límite" : exchange === "si" ? "Sí" : exchange === "no" ? "No" : "sin decidir"}
        detail={`∫ fₙ ${trendText(integralTrend)}, y ∫ f = ${integralText(limitIntegral!)}.`}
        statement={<MathBlock tex={`f_n(x)=${piecesTex(sequence.pieces)}`} />}
      />
      {pointwise!.holds === "no" && (
        <Callout tone="warning">
          El límite que has puesto no parece el puntual: en x = {x(pointwise!.x!)}, fₙ vale {numberText(pointwise!.value!, 4)} con n = 10⁶ y tu f vale {numberText(f(pointwise!.x!), 4)}.
        </Callout>
      )}
      {pointwise!.holds === "casi" && (
        <Callout>
          La convergencia falla en x = {x(pointwise!.x!)}, donde fₙ se acerca a {numberText(pointwise!.value!, 4)}. Un punto suelto tiene medida 0, así que fₙ → f en casi todo punto y las integrales no lo notan.
        </Callout>
      )}
      <PlotChart
        label="Primeras funciones de la sucesión y su límite"
        window={{ x: [left, right] }}
        series={[
          ...PLOTTED.map((n, i) => ({ label: `n = ${n}`, ...SERIES_STYLES[[0, 3, 4, 5][i]], points: curvePoints(piecewise(sequence.pieces, n), left, right, pieceBreaks(sequence.pieces, n), 240) })),
          { label: "f", ...SERIES_STYLES[1], points: curvePoints(f, left, right, pieceBreaks(limit), 240) },
        ]}
      />
      <DataTable
        caption="Integral de cada función y distancia uniforme al límite"
        columns={["n", "∫ fₙ", "sup |fₙ − f|"]}
        rows={report.rows.map((row) => ({ key: row.n, cells: [numberText(row.n), integralText(row.integral), numberText(row.sup!, 4)] }))}
      />
      <DataTable
        caption="Qué hipótesis se cumplen"
        columns={["Hipótesis", "¿Se cumple?", "Por qué"]}
        rows={[
          { key: "u", cells: ["Convergencia uniforme", supTrend!.kind === "cero" ? "Parece que sí" : supTrend!.kind === "dudosa" ? "Sin decidir" : "Parece que no", <Why key="w">{`sup |fₙ − f| ${trendText(supTrend!)}.`}</Why>] },
          {
            key: "m",
            cells: [
              "Creciente y ≥ 0",
              monotoneTheorem ? "Parece que sí" : "No",
              <Why key="w">{!report.nonnegative ? "Toma valores negativos." : monotone.down ? `En x = ${x(monotone.down.x)}, baja al pasar de n = ${monotone.down.n} a la siguiente.` : monotone.kind === "constante" ? "No cambia con n." : "No baja en ninguno de los puntos y valores de n mirados."}</Why>,
            ],
          },
          {
            key: "d",
            cells: [
              "Dominada por g ∈ L₁",
              dominated === "si" ? "Parece que sí" : dominated === "no" ? "Parece que no" : "Sin decidir",
              <Why key="w">{dominated === "si" ? `La menor g posible, sup |fₙ|, tiene integral finita: ya vale ${numberText(last.value, 4)} con ${last.count} funciones y casi no crece.` : last.value === Infinity ? "Ya alguna fₙ tiene integral infinita." : `La integral de máx |f₁|, …, |f_N| no deja de crecer: ${numberText(last.value, 4)} con N = ${last.count}.`}</Why>,
            ],
          },
        ]}
      />
      <DataTable caption="Integral de la envolvente g_N = máx(|f₁|, …, |f_N|)" columns={["N", "∫ g_N"]} rows={report.envelope.map((item) => ({ key: item.count, cells: [item.count, numberText(item.value, 5)] }))} />
      <Callout>
        {monotoneTheorem
          ? "Teorema de la convergencia monótona: fₙ ≥ 0 y creciente, así que lím ∫ fₙ = ∫ lím fₙ, aunque el valor sea ∞."
          : dominated === "si"
            ? "Teorema de la convergencia dominada: hay una función sumable por encima de todas las |fₙ|, así que lím ∫ fₙ = ∫ f."
            : exchange === "no"
              ? "No se cumplen las hipótesis de ninguno de los dos teoremas, y el intercambio falla. Si fₙ ≥ 0, el lema de Fatou solo asegura ∫ lím inf fₙ ≤ lím inf ∫ fₙ, y aquí la desigualdad es estricta."
              : "No se cumplen las hipótesis de los teoremas. Son condiciones suficientes, no necesarias: el intercambio puede salir bien igualmente."}
      </Callout>
      <Steps title="Qué está demostrado y qué no">
        <p>Un contraejemplo, como un punto donde la sucesión baja, sí es una prueba. Lo que «parece» cierto sale de probar muchos puntos y valores de n hasta 10 000: orienta, pero hay que justificarlo.</p>
        <p>Para probar que no hay función dominante se usa que cualquier g con |fₙ| ≤ g cumple g ≥ sup |fₙ|. Si la integral de ese supremo es infinita, g no puede ser sumable.</p>
      </Steps>
    </>
  )
}
