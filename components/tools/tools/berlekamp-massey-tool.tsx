"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, Panel } from "@/components/tools/crypto-parts"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseBits } from "@/lib/tools/crypto/bytes"
import { berlekampMassey, combine, COMBINERS, connectionTex, connectionText, parseConnection, parseSeed, type Bit, type CombinerId, type RegisterSpec } from "@/lib/tools/crypto/lfsr"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const VIEWS = [
  { value: "secuencia", label: "Una secuencia mía" },
  { value: "combinar", label: "Combinar varios LFSR" },
] as const
const COMBINER_OPTIONS = COMBINERS.map((c) => ({ value: c.id, label: c.label }))
const DEFAULTS = {
  vista: "secuencia", secuencia: "11001000", combinador: "geffe",
  f1: "x^2 + x + 1", s1: "10", f2: "x^3 + x + 1", s2: "100", f3: "x^5 + x^2 + 1", s3: "10000", bits: "80",
}

export function BerlekampMasseyTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view = values.vista === "combinar" ? "combinar" : "secuencia"
  const own = parseBits(values.secuencia, "La secuencia", 512)
  const combiner = COMBINERS.find((c) => c.id === values.combinador) ?? COMBINERS[0]
  const length = parseIntegerIn(values.bits, "Los bits", 4, 512)
  const registers = ([1, 2, 3] as const).slice(0, combiner.registers).map((i) => {
    const f = parseConnection(values[`f${i}`])
    return { i, f, seed: f.ok ? parseSeed(values[`s${i}`], f.value.length) : null }
  })
  const specs = registers.flatMap(({ f, seed }): RegisterSpec[] => (f.ok && seed?.ok ? [{ connection: f.value, seed: seed.value }] : []))
  const ready = view === "secuencia" ? own.ok : length.ok && specs.length === combiner.registers

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="De dónde sale la secuencia" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {view === "secuencia" ? (
            <TextAreaField label="Secuencia de bits" rows={4} value={values.secuencia} onChange={(v) => setValue("secuencia", v)} error={own.ok ? null : own.error} hint="Los bits de la clave en flujo, en orden de salida." />
          ) : (
            <>
              <SelectField label="Combinación" value={combiner.id} onChange={(v) => setValue("combinador", v)} options={COMBINER_OPTIONS} />
              {registers.map(({ i, f, seed }) => (
                <div key={i} className="space-y-3">
                  <TextField label={`Conector del registro ${i}`} value={values[`f${i}`]} onChange={(v) => setValue(`f${i}`, v)} error={f.ok ? null : f.error} />
                  <TextField label={`Semilla del registro ${i}`} value={values[`s${i}`]} onChange={(v) => setValue(`s${i}`, v)} error={seed && !seed.ok ? seed.error : null} />
                </div>
              ))}
              <NumberField label="Bits que se generan" value={values.bits} onChange={(v) => setValue("bits", v)} error={length.ok ? null : length.error} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!ready ? <InvalidNotice /> : <Results bits={view === "secuencia" && own.ok ? (own.value as Bit[]) : combine(combiner.id as CombinerId, specs, length.ok ? length.value : 80)} specs={view === "combinar" ? specs : null} combiner={combiner.id} />}
    </ToolLayout>
  )
}

function Results({ bits, specs, combiner }: { bits: Bit[]; specs: RegisterSpec[] | null; combiner: string }) {
  const text = bits.join("")
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const result = useMemo(() => berlekampMassey(bits), [text])
  const L = result.complexity
  const sure = 2 * L <= bits.length
  const [a, b, c] = specs?.map((s) => s.connection.length) ?? []
  return (
    <>
      <ResultCard
        label="Complejidad lineal (celdas del LFSR más corto)"
        value={L}
        statement={L > 0 ? <MathBlock tex={`f(x)=${connectionTex(result.connection)}`} /> : undefined}
        detail={L === 0 ? "La secuencia es nula: no hace falta registro." : sure ? `Con ${bits.length} ≥ 2·${L} bits, ese registro es el único de ${L} celdas que la genera.` : `Hay menos de 2·${L} = ${2 * L} bits: el registro genera la secuencia, pero puede haber otros de la misma longitud.`}
      />
      {specs && (
        <>
          <Panel title="Secuencia combinada">
            <Mono>{text}</Mono>
          </Panel>
          <StatGrid>
            <Stat label="Celdas de cada registro" value={specs.map((s) => s.connection.length).join(", ")} />
            {combiner === "geffe" && <Stat label="Complejidad de Geffe: L₁L₂ + L₂L₃ + L₃" value={a * b + b * c + c} />}
          </StatGrid>
          <Callout tone={sure ? "info" : "warning"}>
            {sure ? "Ya hay bits de sobra: la complejidad no va a subir más." : "Faltan bits para llegar a la complejidad de verdad: sube la longitud."}
            {combiner === "geffe" && " Ojo: la salida de Geffe coincide con el primer registro y con el tercero el 75 % de las veces, y esa correlación permite atacarlos por separado."}
          </Callout>
        </>
      )}
      <PlotChart
        label="Perfil de complejidad lineal"
        xLabel="bits leídos"
        window={{ x: [0, bits.length], y: [0, Math.max(...result.profile, bits.length / 2) * 1.08] }}
        series={[
          { label: "Complejidad de los k primeros bits", ...SERIES_STYLES[0], points: result.profile.flatMap((y, i) => [{ x: i, y }, { x: i + 1, y }]) },
          { label: "k/2 (lo esperado en una secuencia al azar)", ...SERIES_STYLES[1], points: [{ x: 0, y: 0 }, { x: bits.length, y: bits.length / 2 }] },
        ]}
      />
      <DataTable
        caption="El algoritmo bit a bit: si el registro actual falla (discrepancia 1), se corrige"
        columns={["k", "Bit", "Discrepancia", "L", "Conector"]}
        rows={result.steps.map((s) => ({ key: s.index, highlighted: s.discrepancy === 1 && result.steps.length <= 24, cells: [s.index + 1, s.bit, s.discrepancy, s.length, <Mono key="c">{s.length ? connectionText(s.connection) : "—"}</Mono>] }))}
        moreLabel={`Ver los ${result.steps.length} pasos`}
      />
      <Steps title="Por qué importa">
        <p>En un ataque con texto en claro conocido se tienen bits de la clave en flujo (K = M ⊕ C). Si salen de un LFSR de n celdas, 2n bits seguidos bastan para conocer el conector y predecir todos los demás.</p>
        <p>Con {L > 0 ? `L = ${L}` : "L celdas"} se puede hacer también resolviendo un sistema lineal: cada bit a partir del L + 1 es una ecuación xₜ = c₁xₜ₋₁ + … + c_L xₜ₋L con las incógnitas cᵢ. Berlekamp-Massey lo hace sin saber L de antemano. Por eso los cifrados de verdad combinan registros de forma no lineal.</p>
      </Steps>
    </>
  )
}
