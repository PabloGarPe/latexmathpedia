"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { Mono, Panel, TraceRow } from "@/components/tools/crypto-parts"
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
import { hexGroups, toBits } from "@/lib/tools/crypto/bytes"
import { collisionProbability, findCollision, MAX_ATTACK_BITS, valuesNeeded } from "@/lib/tools/crypto/hashes"
import { formatNumber, formatPercent } from "@/lib/tools/format"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const VIEWS = [
  { value: "cumple", label: "Entre B valores posibles" },
  { value: "bits", label: "Resúmenes de n bits" },
  { value: "ataque", label: "Encontrar una colisión de verdad" },
] as const
const DEFAULTS = { vista: "cumple", dias: "365", personas: "23", n: "20", w: "1024", corte: "24", prefijo: "mensaje " }
const integer = (x: number) => (x < 1e15 ? Math.round(x).toLocaleString("es-ES") : formatNumber(x, 4))

export function BirthdayTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const view = VIEWS.find((v) => v.value === values.vista)?.value ?? "cumple"
  const days = parseIntegerIn(values.dias, "B", 2, 1e12)
  const people = parseIntegerIn(values.personas, "El número de elementos", 2, 1e9)
  const bits = parseIntegerIn(values.n, "Los bits", 1, 512)
  const count = parseIntegerIn(values.w, "El número de resúmenes", 2, 1e15)
  const cut = parseIntegerIn(values.corte, "Los bits", 8, MAX_ATTACK_BITS)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué calcular" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />
          {view === "cumple" && (
            <>
              <NumberField label="Valores posibles B" value={values.dias} onChange={(v) => setValue("dias", v)} error={days.ok ? null : days.error} hint="365 si son cumpleaños." />
              <NumberField label="Elementos elegidos w" value={values.personas} onChange={(v) => setValue("personas", v)} error={people.ok ? null : people.error} />
            </>
          )}
          {view === "bits" && (
            <>
              <NumberField label="Bits del resumen n" value={values.n} onChange={(v) => setValue("n", v)} error={bits.ok ? null : bits.error} />
              <NumberField label="Resúmenes calculados w" value={values.w} onChange={(v) => setValue("w", v)} error={count.ok ? null : count.error} />
            </>
          )}
          {view === "ataque" && (
            <>
              <NumberField label="Bits de SHA-256 que se miran" value={values.corte} onChange={(v) => setValue("corte", v)} error={cut.ok ? null : cut.error} hint={`De 8 a ${MAX_ATTACK_BITS}. Cada dos bits más, el doble de trabajo.`} />
              <TextField label="Los mensajes empiezan por" value={values.prefijo} onChange={(v) => setValue("prefijo", v)} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {view === "ataque" ? (
        cut.ok ? <AttackResults bits={cut.value} prefix={values.prefijo.slice(0, 100)} /> : <InvalidNotice />
      ) : view === "cumple" ? (
        days.ok && people.ok ? <ProbabilityResults B={days.value} w={people.value} /> : <InvalidNotice />
      ) : bits.ok && count.ok ? (
        <ProbabilityResults B={2 ** bits.value} w={count.value} bits={bits.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function ProbabilityResults({ B, w, bits }: { B: number; w: number; bits?: number }) {
  const p = useMemo(() => collisionProbability(w, B), [w, B])
  const targets = useMemo(() => [0.01, 0.1, 0.5, 0.9, 0.99].map((x) => ({ x, need: B <= 2 ** 40 ? valuesNeeded(x, B) : Math.sqrt(-2 * B * Math.log1p(-x)) })), [B])
  const top = Math.max(w, targets[4].need) * 1.05
  return (
    <>
      <ResultCard statement={<MathBlock tex={"P=1-\\prod_{i=1}^{w-1}\\left(1-\\frac{i}{B}\\right)\\approx 1-e^{-w(w-1)/2B}"} />} label="Probabilidad de que dos coincidan" value={formatPercent(p, 5)} detail={`w = ${integer(w)}${bits ? `, B = 2^${bits}` : `, B = ${integer(B)}`}.`} />
      <StatGrid>
        <Stat label="Para llegar al 50 %" value={integer(targets[2].need)} />
        <Stat label="1,2·√B" value={integer(1.2 * Math.sqrt(B))} />
        <Stat label="Parejas que se comparan" value={integer((w * (w - 1)) / 2)} />
      </StatGrid>
      <PlotChart label="Probabilidad de coincidencia según el número de elementos" xLabel="w" window={{ x: [0, top], y: [0, 1] }} series={[
        { label: "Probabilidad", ...SERIES_STYLES[0], points: Array.from({ length: 121 }, (_, i) => ({ x: (top * i) / 120, y: i === 0 ? 0 : -Math.expm1(-((((top * i) / 120) * Math.max((top * i) / 120 - 1, 0)) / (2 * B))) })) },
        { label: "Lo que has escrito", ...SERIES_STYLES[4], dots: true, points: [{ x: w, y: p }] },
      ]} />
      <DataTable caption="Cuántos hacen falta" columns={["Probabilidad", "Elementos"]} rows={targets.map((t) => ({ key: t.x, cells: [formatPercent(t.x), integer(t.need)] }))} />
      <Steps title="Por qué son tan pocos">
        <p>Con w elementos hay w(w − 1)/2 parejas, que crecen con el cuadrado. Por eso basta con el orden de √B, y no de B. En un resumen de n bits eso es 2ⁿᐟ²: uno de 128 bits da solo 64 bits de seguridad frente a colisiones, y por eso SHA-256 mide 256.</p>
        <p>Para encontrar un mensaje con un resumen dado (preimagen) el cumpleaños no ayuda: hacen falta del orden de 2ⁿ intentos.</p>
      </Steps>
    </>
  )
}

function AttackResults({ bits, prefix }: { bits: number; prefix: string }) {
  const found = useMemo(() => findCollision(bits, prefix), [bits, prefix])
  return (
    <>
      <ResultCard label={`Dos mensajes con los mismos ${bits} primeros bits de SHA-256`} value={<Mono className="block text-lg font-semibold">«{found.first}» y «{found.second}»</Mono>} detail={`Encontrados tras ${integer(found.tries)} intentos. Lo esperado es ${integer(Math.sqrt((Math.PI / 2) * 2 ** bits))}.`} />
      <Panel title="Comprobación">
        <TraceRow label="Bits comunes"><Mono>{found.prefix}</Mono></TraceRow>
        {[found.first, found.second].map((m, i) => (
          <TraceRow key={i} label={`SHA-256(«${m}»)`}>
            <Mono>{hexGroups(found.digests[i])}</Mono>
            <span className="block text-xs text-muted-foreground">En binario empieza por {found.digests[i].slice(0, 4).map((b) => toBits(b, 8)).join(" ")}</span>
          </TraceRow>
        ))}
      </Panel>
      <Steps title="El ataque genérico">
        <p>Se resumen mensajes numerados y se guarda cada resultado en una tabla hasta que uno ya estaba. No usa ninguna debilidad de SHA-256: funciona con cualquier función resumen y solo depende del número de bits. Con los 256 bits enteros harían falta unas 2¹²⁸ pruebas.</p>
      </Steps>
    </>
  )
}
