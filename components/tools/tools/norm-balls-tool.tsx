"use client"

import { useMemo } from "react"
import { errorOf, numberTex, numberText, readExponent, superscript } from "@/components/tools/analysis-parts"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { ballArea, equivalence, midpointNorm } from "@/lib/tools/analysis/lp-spaces"
import { unitBall, vectorNorm } from "@/lib/tools/numeric/vector-norms"
import { parseNumberList } from "@/lib/tools/parse-number"

const DEFAULTS = { p: "1", q: "2", n: "2", v: "3; -4" }
const EXAMPLES = [
  { label: "Suma y euclídea", values: { p: "1", q: "2" } },
  { label: "Euclídea y máximo", values: { p: "2", q: "inf" } },
  { label: "p = 1/2, no es norma", values: { p: "1/2", q: "1" } },
  { label: "p = 4 y p = 4/3", values: { p: "4/3", q: "4" } },
]
const DIMENSIONS = [2, 3, 4, 5, 10, 100].map((n) => ({ value: String(n), label: `ℝ${superscript(n)}` }))

export function NormBallsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const p = useMemo(() => readExponent(values.p, 0.25), [values.p])
  const q = useMemo(() => readExponent(values.q, 0.25), [values.q])
  const n = DIMENSIONS.some((item) => item.value === values.n) ? Number(values.n) : 2
  const v = useMemo(() => parseNumberList(values.v), [values.v])
  const vectorError = v.invalid ? `No entiendo «${v.invalid}».` : v.values.length === 0 ? "Escribe al menos una coordenada." : v.values.length > 12 ? "Como mucho 12 coordenadas." : null
  return (
    <ToolLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-3">
            <TextField label="p" value={values.p} onChange={(x) => setValue("p", x)} error={errorOf(p)} hint="Desde 1/4, o inf." />
            <TextField label="q" value={values.q} onChange={(x) => setValue("q", x)} error={errorOf(q)} />
          </div>
          <SelectField label="Constantes de equivalencia en" value={String(n)} onChange={(x) => setValue("n", x)} options={DIMENSIONS} />
          <TextField label="Vector x" value={values.v} onChange={(x) => setValue("v", x)} error={vectorError} hint="Coordenadas separadas por punto y coma o espacios." />
          <ExampleButtons
            examples={EXAMPLES}
            onPick={(example) => {
              setValue("p", example.p)
              setValue("q", example.q)
            }}
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {p.ok && q.ok && !vectorError ? <Results p={p.value} q={q.value} n={n} v={v.values} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ p, q, n, v }: { p: number; q: number; n: number; v: number[] }) {
  const { low, high } = equivalence(p, q, n)
  const plane = equivalence(p, q, 2)
  const [P, Q] = [numberText(p, 4), numberText(q, 4)]
  const [np, nq] = [vectorNorm(v, p), vectorNorm(v, q)]
  // c‖x‖_q ≤ ‖x‖_p ≤ C‖x‖_q  ⟺  B_q(1/C) ⊂ B_p(1) ⊂ B_q(1/c).
  const scaled = (exponent: number, radius: number) => {
    const points = unitBall(exponent, 360).map(({ x, y }) => ({ x: x * radius, y: y * radius }))
    return [...points, points[0]]
  }
  const bad = [...new Set([p, q])].filter((item) => item < 1)
  const texP = numberTex(p, 4)
  const texQ = numberTex(q, 4)
  return (
    <>
      <ResultCard
        label={`En ℝ${superscript(n)}, mejores constantes entre ‖·‖_${P} y ‖·‖_${Q}`}
        value={`${numberText(low, 5)} y ${numberText(high, 5)}`}
        detail={p === q ? "Es la misma norma." : "Se alcanzan: una en e₁ = (1, 0, …, 0) y la otra en (1, 1, …, 1)."}
        statement={<MathBlock tex={`${low === 1 ? "" : `${numberTex(low, 5)}\\,`}\\|x\\|_{${texQ}}\\;\\le\\;\\|x\\|_{${texP}}\\;\\le\\;${high === 1 ? "" : `${numberTex(high, 5)}\\,`}\\|x\\|_{${texQ}}`} />}
      />
      {bad.length > 0 && (
        <Callout tone="warning">
          Con p = {bad.map((item) => numberText(item, 4)).join(" y ")} no hay norma. e₁ y e₂ están en la bola unidad, pero su punto medio (1/2, 1/2) tiene «norma» {numberText(midpointNorm(bad[0]), 4)} &gt; 1: la bola no es convexa y falla la desigualdad triangular.
        </Callout>
      )}
      <PlotChart
        label={`Bolas unidad de ‖·‖_${P} y ‖·‖_${Q} en el plano`}
        square
        height={360}
        series={[
          { label: `‖x‖_${P} = 1`, ...SERIES_STYLES[0], points: scaled(p, 1) },
          ...(p === q
            ? []
            : [
                { label: `‖x‖_${Q} = ${numberText(1 / plane.high, 4)}`, ...SERIES_STYLES[1], points: scaled(q, 1 / plane.high) },
                { label: `‖x‖_${Q} = ${numberText(1 / plane.low, 4)}`, ...SERIES_STYLES[2], points: scaled(q, 1 / plane.low) },
              ]),
        ]}
      />
      {p !== q && <Callout>En el plano, la bola de p = {P} queda encajada entre dos bolas de q = {Q}. Eso es lo que dicen las constantes, y por eso las dos dan los mismos abiertos y las mismas sucesiones convergentes.</Callout>}
      <DataTable
        caption={`El vector (${v.map((x) => numberText(x, 4)).join("; ")})`}
        columns={["Exponente", "‖x‖"]}
        rows={[...new Set([1, 1.5, 2, 3, 10, Infinity, p, q])].sort((x, y) => x - y).map((item) => ({ key: item, highlighted: item === p || item === q, cells: [numberText(item, 4), numberText(vectorNorm(v, item))] }))}
      />
      <StatGrid>
        <Stat label={`‖x‖_${P} / ‖x‖_${Q}`} value={nq === 0 ? "—" : numberText(np / nq, 5)} />
        <Stat label={`Área de la bola p = ${P}`} value={numberText(ballArea(p), 5)} />
        {p !== q && <Stat label={`Área de la bola q = ${Q}`} value={numberText(ballArea(q), 5)} />}
      </StatGrid>
      <Steps title="De dónde salen las constantes">
        <MathBlock tex="r\le s\;\Rightarrow\;\|x\|_s\le\|x\|_r\le n^{\frac1r-\frac1s}\,\|x\|_s" />
        <p>La primera desigualdad se prueba con ‖x‖_s = 1: cada |xᵢ| ≤ 1, así que |xᵢ|^s ≤ |xᵢ|^r. La segunda es Hölder aplicado a |x|^r y a la constante 1.</p>
        <p>El factor depende de la dimensión y crece con n. En dimensión infinita deja de haber constante, y las normas L_p ya no son equivalentes.</p>
      </Steps>
    </>
  )
}
